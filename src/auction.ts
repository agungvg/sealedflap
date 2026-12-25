import { createHash, randomBytes } from "node:crypto";

/**
 * Sealed-bid batch auction for the pre-launch raise.
 *
 * Why batch + sealed: on a bonding curve the first blocks are a sniper race —
 * bots see pending buys and front-run, honest participants leak size/intent.
 * Here every bid is a salted hash commitment during the commit window (amount
 * and limit price hidden), reveals happen after close, and everyone clears at
 * ONE uniform price with pro-rata fill above the cap. Speed buys nothing.
 *
 * Honest scope: commitments hide bid contents until reveal; they are not ZK.
 * Bidder addresses are pseudonymous, not anonymous — pair with a privacy
 * rail (mixnet routing / private payments) for network/address privacy.
 * This module is the mechanism + accounting; settlement is simulated and
 * labeled as such. No funds move here.
 */
export interface Bid {
  bidder: string;
  amountBnb: number;
  limitPriceBnbPerM: number; // max BNB per 1M tokens
}
export interface Commitment { bidder: string; commitment: string; committedAt: number }
export interface Allocation {
  bidder: string; filledBnb: number; refundBnb: number; tokensM: number; status: "filled" | "partial" | "rejected" | "invalid-reveal";
}
export interface ClearingResult {
  clearingPriceBnbPerM: number | null;
  totalCommittedBnb: number;
  totalFilledBnb: number;
  allocations: Allocation[];
  settlement: "SIMULATED_SETTLEMENT_NOT_ONCHAIN";
}

export function commitBid(bid: Bid, saltHex = randomBytes(16).toString("hex")): { commitment: Commitment; saltHex: string } {
  const commitment = createHash("sha256")
    .update(`sealedflap:v1:${bid.bidder.toLowerCase()}:${bid.amountBnb}:${bid.limitPriceBnbPerM}:${saltHex}`)
    .digest("hex");
  return { commitment: { bidder: bid.bidder, commitment, committedAt: Date.now() }, saltHex };
}

export function verifyReveal(c: Commitment, bid: Bid, saltHex: string): boolean {
  if (c.bidder.toLowerCase() !== bid.bidder.toLowerCase()) return false;
  const again = createHash("sha256")
    .update(`sealedflap:v1:${bid.bidder.toLowerCase()}:${bid.amountBnb}:${bid.limitPriceBnbPerM}:${saltHex}`)
    .digest("hex");
  return again === c.commitment;
}

/**
 * Uniform-price clearing: sort by limit price desc, fill until raise target,
 * clearing price = lowest filled limit. Per-wallet cap applied before fill
 * (excess refunded). Ties at clearing price fill pro-rata. Deterministic:
 * no timestamp/order advantage inside the batch.
 */
export function clearAuction(
  reveals: { commitment: Commitment; bid: Bid; saltHex: string }[],
  opts: { raiseTargetBnb: number; perWalletCapPct: number; supplyForRaiseM: number },
): ClearingResult {
  const capBnb = (opts.raiseTargetBnb * opts.perWalletCapPct) / 100;
  const allocations: Allocation[] = [];
  const valid: Bid[] = [];
  for (const r of reveals) {
    if (!verifyReveal(r.commitment, r.bid, r.saltHex) || r.bid.amountBnb <= 0 || r.bid.limitPriceBnbPerM <= 0) {
      allocations.push({ bidder: r.bid.bidder, filledBnb: 0, refundBnb: Math.max(0, r.bid.amountBnb), tokensM: 0, status: "invalid-reveal" });
    } else valid.push(r.bid);
  }
  // Merge same bidder (cap is per wallet, splitting bids gains nothing).
  const merged = new Map<string, Bid>();
  for (const b of valid) {
    const k = b.bidder.toLowerCase();
    const prev = merged.get(k);
    if (prev) { prev.amountBnb += b.amountBnb; prev.limitPriceBnbPerM = Math.min(prev.limitPriceBnbPerM, b.limitPriceBnbPerM); }
    else merged.set(k, { ...b });
  }
  const bids = [...merged.values()].sort((a, b) => b.limitPriceBnbPerM - a.limitPriceBnbPerM || a.bidder.localeCompare(b.bidder));
  let remaining = opts.raiseTargetBnb;
  let clearing: number | null = null;
  const filled = new Map<string, number>();
  for (const b of bids) {
    if (remaining <= 0) break;
    const take = Math.min(b.amountBnb, capBnb, remaining);
    if (take > 0) { filled.set(b.bidder, take); remaining -= take; clearing = b.limitPriceBnbPerM; }
  }
  // Pro-rata fairness at the margin: if oversubscribed at clearing price,
  // scale marginal fills so order within the batch never matters.
  if (clearing !== null && remaining <= 0) {
    const marginal = bids.filter((b) => b.limitPriceBnbPerM === clearing);
    const above = bids.filter((b) => b.limitPriceBnbPerM > (clearing as number));
    const aboveFilled = above.reduce((s, b) => s + (filled.get(b.bidder) ?? 0), 0);
    const room = opts.raiseTargetBnb - aboveFilled;
    const demand = marginal.reduce((s, b) => s + Math.min(b.amountBnb, capBnb), 0);
    if (demand > room && demand > 0) {
      for (const b of marginal) filled.set(b.bidder, (Math.min(b.amountBnb, capBnb) * room) / demand);
    }
  }
  let totalFilled = 0;
  for (const b of bids) {
    const fill = filled.get(b.bidder) ?? 0;
    totalFilled += fill;
    allocations.push({
      bidder: b.bidder,
      filledBnb: round(fill),
      refundBnb: round(b.amountBnb - fill),
      tokensM: clearing && fill > 0 ? round((fill / clearing) * 1) : 0,
      status: fill === 0 ? "rejected" : fill < b.amountBnb ? "partial" : "filled",
    });
  }
  void opts.supplyForRaiseM;
  return {
    clearingPriceBnbPerM: clearing,
    totalCommittedBnb: round(valid.reduce((s, b) => s + b.amountBnb, 0)),
    totalFilledBnb: round(totalFilled),
    allocations,
    settlement: "SIMULATED_SETTLEMENT_NOT_ONCHAIN",
  };
}
const round = (n: number) => Math.round(n * 1e6) / 1e6;
