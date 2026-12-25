#!/usr/bin/env node
import { clearAuction, commitBid } from "./auction.js";
import { disclosureManifest, launchPlan } from "./launchplan.js";
import { serveMcp } from "./mcp.js";
import { portalStatus } from "./portal.js";
import { preflight } from "./policy.js";
import { sampleBids, sampleConfig } from "./sample.js";

const cmd = process.argv[2] ?? "demo";
const print = (x: unknown) => console.log(JSON.stringify(x, null, 2));

async function demo(): Promise<void> {
  console.log("SealedFlap demo — privacy-powered fair launch on Flap (BNB Chain)");
  console.log("No signing, no token launched, settlement simulated and labeled.\n");
  try {
    console.log("1) Live Flap Portal check (read-only, allowlisted RPC):");
    print(await portalStatus());
  } catch (e) {
    console.log(`1) Portal check unavailable offline: ${String(e)} (labeled, not faked)`);
  }
  console.log("\n2) Fair-launch preflight (sample config):");
  print(preflight(sampleConfig));
  console.log("\n3) Guardrail block example (dev buy 40% of raise, wallet cap 50%):");
  print(preflight({ ...sampleConfig, devBuyBnb: 8, perWalletCapPct: 50 }).findings.filter((f) => f.level === "block"));
  console.log("\n4) Sealed-bid batch auction: commit (hashes only) -> reveal -> uniform clearing");
  const reveals = sampleBids.map((bid) => { const { commitment, saltHex } = commitBid(bid); return { commitment, bid, saltHex }; });
  print(reveals.map((r) => r.commitment));
  print(clearAuction(reveals, { raiseTargetBnb: 3, perWalletCapPct: 40, supplyForRaiseM: 200 }));
  console.log("\n5) Dry-run launch plan (human signs, we cannot):");
  print(launchPlan(sampleConfig));
}

switch (cmd) {
  case "demo": await demo(); break;
  case "portal": print(await portalStatus()); break;
  case "preflight": print(preflight(sampleConfig)); break;
  case "plan": print(launchPlan(sampleConfig)); break;
  case "manifest": print(disclosureManifest(sampleConfig)); break;
  case "mcp": serveMcp(); break;
  default:
    console.log("Usage: sealedflap <demo|portal|preflight|plan|manifest|mcp>");
    process.exitCode = 1;
}
