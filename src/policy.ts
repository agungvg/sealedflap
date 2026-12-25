import type { Finding, LaunchConfig, PreflightResult } from "./types.js";

/**
 * Fair-launch guardrails. Privacy must protect participants, not hide a rug:
 * the creator side is held to stricter disclosure than bidders.
 */
export function preflight(cfg: LaunchConfig): PreflightResult {
  const f: Finding[] = [];
  const add = (level: Finding["level"], rule: string, detail: string) => f.push({ level, rule, detail });

  if (!cfg.name.trim() || cfg.name.length > 64) add("block", "name", "Token name empty or >64 bytes (Flap limit).");
  if (!/^[A-Z0-9]{2,16}$/.test(cfg.symbol)) add("block", "symbol", "Symbol must be 2-16 chars A-Z0-9.");
  if (!cfg.metadataCid) add("warn", "metadata", "No IPFS metadata CID yet — upload via Flap upload API before launch; indexer only reads what Flap pinned.");
  else if (!/^(ipfs:\/\/)?[a-zA-Z0-9]{46,}$/.test(cfg.metadataCid)) add("block", "metadata", "Metadata CID malformed.");

  const split = cfg.taxSplit.marketingBps + cfg.taxSplit.dividendBps + cfg.taxSplit.burnBps + cfg.taxSplit.lpBps;
  if (cfg.taxToken) {
    if (split !== 10000) add("block", "tax-split", `Tax split sums to ${split} bps, must be exactly 10000.`);
    if (cfg.buyTaxBps > 1000 || cfg.sellTaxBps > 1000) add("block", "tax-cap", "Flap tax cap is 10% (1000 bps) per side.");
    if (cfg.buyTaxBps > 500 || cfg.sellTaxBps > 500) add("warn", "tax-high", "Tax above 5% — disclose use of proceeds prominently.");
    if (Math.abs(cfg.buyTaxBps - cfg.sellTaxBps) > 300) add("warn", "tax-asymmetry", "Buy/sell tax asymmetry >3% can trap sellers.");
    if (!cfg.beneficiary) add("block", "beneficiary", "Tax token needs a beneficiary/vault — anonymous tax sink is a rug vector.");
  } else if (cfg.buyTaxBps !== 0 || cfg.sellTaxBps !== 0) {
    add("block", "tax-nontax", "Standard token must have zero tax fields.");
  }

  if (cfg.raiseTargetBnb > 0 && cfg.devBuyBnb / cfg.raiseTargetBnb > 0.05)
    add("block", "dev-buy", `Dev buy is ${((cfg.devBuyBnb / cfg.raiseTargetBnb) * 100).toFixed(1)}% of raise target (>5% cap).`);
  else if (cfg.devBuyBnb > 0) add("ok", "dev-buy", "Dev buy within 5% of raise target, disclosed in manifest.");

  if (cfg.perWalletCapPct > 5) add("block", "wallet-cap", "Per-wallet cap >5% lets one wallet dominate the batch.");
  else if (cfg.perWalletCapPct <= 0) add("block", "wallet-cap", "Per-wallet cap must be >0.");
  else add("ok", "wallet-cap", `Per-wallet cap ${cfg.perWalletCapPct}% enforced at clearing, not by speed.`);

  if (cfg.teamAllocationPct > 20) add("block", "team-alloc", "Team allocation >20%.");
  if (cfg.teamAllocationPct > 0 && cfg.teamVestingMonths < 6) add("warn", "vesting", "Team allocation with <6mo vesting.");
  if (cfg.liquidityLockMonths < 6) add("warn", "lp-lock", "Liquidity lock <6 months.");
  if (cfg.antiFarmerHours < 1) add("warn", "anti-farmer", "Anti-farmer window <1h — snipers farm the first blocks.");

  const d = cfg.disclosure;
  if (!d.beneficiaryNamed) add("warn", "disclosure", "Beneficiary not named publicly.");
  if (!d.teamWalletsListed) add("warn", "disclosure", "Team wallets not listed.");
  if (!d.vestingPublished) add("warn", "disclosure", "Vesting schedule not published.");
  if (cfg.taxToken && !d.taxUsePublished) add("warn", "disclosure", "Tax use-of-proceeds not published.");
  if (!d.auditOrReview) add("warn", "disclosure", "No audit/review claimed — say so plainly, do not imply one.");

  const blocks = f.filter((x) => x.level === "block").length;
  const warns = f.filter((x) => x.level === "warn").length;
  const score = Math.max(0, 100 - blocks * 25 - warns * 6);
  return { verdict: blocks ? "block" : warns ? "warn" : "allow", score, findings: f };
}
