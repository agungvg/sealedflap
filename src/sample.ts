import type { LaunchConfig } from "./types.js";
import type { Bid } from "./auction.js";

export const sampleConfig: LaunchConfig = {
  name: "SealedFlap Demo",
  symbol: "SEAL",
  metadataCid: null,
  quoteToken: "BNB",
  taxToken: true,
  buyTaxBps: 300,
  sellTaxBps: 300,
  taxSplit: { marketingBps: 4000, dividendBps: 3000, burnBps: 1000, lpBps: 2000 },
  beneficiary: "0x1111111111111111111111111111111111111111",
  devBuyBnb: 0.5,
  raiseTargetBnb: 20,
  perWalletCapPct: 5,
  teamAllocationPct: 10,
  teamVestingMonths: 12,
  liquidityLockMonths: 12,
  antiFarmerHours: 24,
  disclosure: {
    beneficiaryNamed: true, teamWalletsListed: true, vestingPublished: true,
    taxUsePublished: true, auditOrReview: false,
  },
};

export const sampleBids: Bid[] = [
  { bidder: "0xAaaa000000000000000000000000000000000001", amountBnb: 1.0, limitPriceBnbPerM: 0.30 },
  { bidder: "0xBbbb000000000000000000000000000000000002", amountBnb: 5.0, limitPriceBnbPerM: 0.28 }, // whale, capped at 1 BNB (5% of 20)
  { bidder: "0xCccc000000000000000000000000000000000003", amountBnb: 0.8, limitPriceBnbPerM: 0.25 },
  { bidder: "0xDddd000000000000000000000000000000000004", amountBnb: 1.0, limitPriceBnbPerM: 0.25 },
  { bidder: "0xEeee000000000000000000000000000000000005", amountBnb: 0.5, limitPriceBnbPerM: 0.10 }, // below clearing if oversubscribed
];
