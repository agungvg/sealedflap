import { describe, expect, it } from "vitest";
import { clearAuction, commitBid, verifyReveal } from "../src/auction.js";
import { launchPlan } from "../src/launchplan.js";
import { preflight } from "../src/policy.js";
import { FLAP_BSC, RPC_ALLOWLIST } from "../src/portal.js";
import { sampleBids, sampleConfig } from "../src/sample.js";

const revealsOf = (bids = sampleBids) =>
  bids.map((bid) => { const { commitment, saltHex } = commitBid(bid); return { commitment, bid, saltHex }; });

describe("sealed-bid auction", () => {
  it("commitment hides bid and verifies reveal; tamper fails", () => {
    const bid = sampleBids[0];
    const { commitment, saltHex } = commitBid(bid);
    expect(commitment.commitment).toMatch(/^[0-9a-f]{64}$/);
    expect(verifyReveal(commitment, bid, saltHex)).toBe(true);
    expect(verifyReveal(commitment, { ...bid, amountBnb: 99 }, saltHex)).toBe(false);
  });
  it("uniform clearing, whale capped, order irrelevant", () => {
    const a = clearAuction(revealsOf(), { raiseTargetBnb: 3, perWalletCapPct: 40, supplyForRaiseM: 200 });
    const b = clearAuction(revealsOf([...sampleBids].reverse()), { raiseTargetBnb: 3, perWalletCapPct: 40, supplyForRaiseM: 200 });
    expect(a.totalFilledBnb).toBeCloseTo(3, 6);
    expect(a.clearingPriceBnbPerM).toBe(b.clearingPriceBnbPerM);
    const whale = a.allocations.find((x) => x.bidder.startsWith("0xBbbb"));
    expect(whale?.filledBnb).toBeLessThanOrEqual(1.2 + 1e-9); // 40% of 3
    expect(a.settlement).toBe("SIMULATED_SETTLEMENT_NOT_ONCHAIN");
  });
  it("invalid reveal is rejected and refunded in accounting", () => {
    const r = revealsOf();
    r[0] = { ...r[0], bid: { ...r[0].bid, amountBnb: 50 } };
    const out = clearAuction(r, { raiseTargetBnb: 3, perWalletCapPct: 40, supplyForRaiseM: 200 });
    expect(out.allocations.some((x) => x.status === "invalid-reveal")).toBe(true);
  });
  it("splitting bids across same wallet gains nothing vs cap", () => {
    const split = [
      { bidder: "0xSame000000000000000000000000000000000001", amountBnb: 2, limitPriceBnbPerM: 0.3 },
      { bidder: "0xSame000000000000000000000000000000000001", amountBnb: 2, limitPriceBnbPerM: 0.3 },
    ];
    const out = clearAuction(revealsOf(split), { raiseTargetBnb: 10, perWalletCapPct: 10, supplyForRaiseM: 200 });
    expect(out.totalFilledBnb).toBeLessThanOrEqual(1 + 1e-9);
  });
});

describe("fair-launch guardrails", () => {
  it("sample config passes with warnings only (metadata/audit gaps named)", () => {
    const pf = preflight(sampleConfig);
    expect(pf.verdict).toBe("warn");
    expect(pf.score).toBeGreaterThan(70);
  });
  it("blocks dev-buy dominance, whale cap, bad tax split, anonymous beneficiary", () => {
    expect(preflight({ ...sampleConfig, devBuyBnb: 8 }).verdict).toBe("block");
    expect(preflight({ ...sampleConfig, perWalletCapPct: 50 }).verdict).toBe("block");
    expect(preflight({ ...sampleConfig, taxSplit: { marketingBps: 1, dividendBps: 0, burnBps: 0, lpBps: 0 } }).verdict).toBe("block");
    expect(preflight({ ...sampleConfig, beneficiary: null }).verdict).toBe("block");
    expect(preflight({ ...sampleConfig, buyTaxBps: 2000 }).verdict).toBe("block");
  });
});

describe("launch plan + portal constants", () => {
  it("dry-run only, correct entry point and vanity suffix", () => {
    const plan = launchPlan(sampleConfig);
    expect(plan.dryRun).toBe(true);
    expect(plan.entryPoint).toBe("Portal.newTokenV6");
    expect(plan.vanitySuffixRequired).toContain("7777");
    expect(plan.contract).toBe(FLAP_BSC.portal);
  });
  it("RPC allowlist is exactly the four approved endpoints", () => {
    expect(RPC_ALLOWLIST).toHaveLength(4);
    expect(RPC_ALLOWLIST.every((u) => u.startsWith("https://"))).toBe(true);
  });
});
