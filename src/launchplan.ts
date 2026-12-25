import { FLAP_BSC } from "./portal.js";
import { preflight } from "./policy.js";
import type { LaunchConfig } from "./types.js";

/**
 * Dry-run launch plan: the exact Portal.newTokenV6 parameter draft a human
 * would review and sign themselves. This code has no signer and cannot
 * launch — by construction, not by policy flag.
 */
export function launchPlan(cfg: LaunchConfig) {
  const pf = preflight(cfg);
  return {
    dryRun: true,
    signing: "NONE — human reviews and signs in their own wallet; SealedFlap never holds keys",
    chain: { name: "BNB Chain", chainId: FLAP_BSC.chainId },
    contract: cfg.taxToken ? FLAP_BSC.portal : FLAP_BSC.portal,
    entryPoint: "Portal.newTokenV6",
    vanitySuffixRequired: cfg.taxToken ? "7777 (tax token)" : "8888 (standard token)",
    paramsDraft: {
      name: cfg.name,
      symbol: cfg.symbol,
      meta: cfg.metadataCid ?? "TODO: upload metadata JSON via https://funcs.flap.sh/api/upload, paste CID",
      quoteToken: cfg.quoteToken === "BNB" ? "0x0000000000000000000000000000000000000000 (native BNB)" : cfg.quoteToken,
      tokenVersion: cfg.taxToken ? "TOKEN_TAXED_V3" : "TOKEN_V2_PERMIT",
      buyTaxRateBps: cfg.buyTaxBps,
      sellTaxRateBps: cfg.sellTaxBps,
      taxSplitBps: cfg.taxSplit,
      beneficiary: cfg.beneficiary ?? "TODO: named beneficiary or vault",
      devBuyBnb: cfg.devBuyBnb,
      salt: "TODO: mine CREATE2 vanity salt for required suffix (docs.flap.sh salt-finding)",
    },
    preflight: pf,
    launchAllowedByPolicy: pf.verdict !== "block",
  };
}

export function disclosureManifest(cfg: LaunchConfig) {
  return {
    token: { name: cfg.name, symbol: cfg.symbol },
    staysPrivate: [
      "Bid amounts and limit prices during the commit window (salted hash commitments)",
      "Losing/rejected bid sizes after clearing (only aggregate totals published)",
      "Participant network metadata if bids are submitted via a privacy rail (roadmap integration)",
    ],
    staysPublic: [
      "Creator/beneficiary identity claim, team wallets, vesting schedule",
      "Tax rates, tax split, use of proceeds",
      "Clearing price, total filled, per-wallet cap, auction rules (this manifest, hashed)",
      "Dev buy size and team allocation %",
    ],
    verifiableByAnyone: [
      "Commitments match reveals (sha256, open algorithm)",
      "Clearing recomputes deterministically from revealed bids — order in batch is irrelevant",
      "Flap Portal/VaultPortal code presence on BSC (eth_getCode, allowlisted RPC)",
      "Preflight guardrail verdict from the published config",
    ],
    honestLimits: [
      "Commit-reveal is not ZK: reveals are public after close; bidder addresses are pseudonymous",
      "Settlement in this build is simulated and labeled; no token was launched, no funds moved",
      "Sybil resistance is cap+cost based, not identity based — a funded actor can split wallets; cap raises cost, does not eliminate it",
    ],
    config: cfg,
  };
}
