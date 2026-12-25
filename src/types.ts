export interface LaunchConfig {
  name: string;
  symbol: string;
  /** IPFS CID of Flap metadata JSON, or null if not uploaded yet. */
  metadataCid: string | null;
  quoteToken: "BNB" | string; // "BNB" native, else 0x address
  taxToken: boolean;
  buyTaxBps: number;
  sellTaxBps: number;
  /** Tax split, must sum to 10000. */
  taxSplit: { marketingBps: number; dividendBps: number; burnBps: number; lpBps: number };
  beneficiary: string | null;
  /** Creator/dev initial buy in BNB. */
  devBuyBnb: number;
  /** Planned total raise target in BNB (auction). */
  raiseTargetBnb: number;
  /** Per-wallet allocation cap as % of raise. */
  perWalletCapPct: number;
  teamAllocationPct: number;
  teamVestingMonths: number;
  liquidityLockMonths: number;
  antiFarmerHours: number;
  disclosure: {
    beneficiaryNamed: boolean;
    teamWalletsListed: boolean;
    vestingPublished: boolean;
    taxUsePublished: boolean;
    auditOrReview: boolean;
  };
}

export interface Finding {
  level: "block" | "warn" | "ok";
  rule: string;
  detail: string;
}

export interface PreflightResult {
  verdict: "allow" | "warn" | "block";
  score: number; // 0..100 fairness/transparency
  findings: Finding[];
}
