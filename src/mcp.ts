import { createInterface } from "node:readline";
import { clearAuction, commitBid } from "./auction.js";
import { disclosureManifest, launchPlan } from "./launchplan.js";
import { portalStatus } from "./portal.js";
import { preflight } from "./policy.js";
import { sampleBids, sampleConfig } from "./sample.js";
import type { LaunchConfig } from "./types.js";

/** Minimal MCP stdio server (JSON-RPC 2.0, tools/list + tools/call). */
const TOOLS = [
  { name: "portal_status", description: "Live read-only Flap Portal/VaultPortal code check on BSC via allowlisted RPC", inputSchema: { type: "object", properties: {} } },
  { name: "launch_preflight", description: "Fair-launch guardrails verdict for a launch config (defaults to sample)", inputSchema: { type: "object", properties: { config: { type: "object" } } } },
  { name: "launch_plan", description: "Dry-run Portal.newTokenV6 parameter draft. No signer, cannot launch.", inputSchema: { type: "object", properties: { config: { type: "object" } } } },
  { name: "auction_simulate", description: "Sealed-bid commit -> reveal -> uniform-price clearing simulation (labeled simulated settlement)", inputSchema: { type: "object", properties: { raiseTargetBnb: { type: "number" }, perWalletCapPct: { type: "number" } } } },
  { name: "disclosure_manifest", description: "What stays private / public / verifiable for a launch config", inputSchema: { type: "object", properties: { config: { type: "object" } } } },
];

async function call(name: string, args: Record<string, unknown>): Promise<unknown> {
  const cfg = (args.config as LaunchConfig | undefined) ?? sampleConfig;
  switch (name) {
    case "portal_status": return portalStatus();
    case "launch_preflight": return preflight(cfg);
    case "launch_plan": return launchPlan(cfg);
    case "disclosure_manifest": return disclosureManifest(cfg);
    case "auction_simulate": {
      const reveals = sampleBids.map((bid) => { const { commitment, saltHex } = commitBid(bid); return { commitment, bid, saltHex }; });
      return clearAuction(reveals, {
        raiseTargetBnb: Number(args.raiseTargetBnb ?? 3),
        perWalletCapPct: Number(args.perWalletCapPct ?? 40),
        supplyForRaiseM: 200,
      });
    }
    default: throw new Error(`unknown tool ${name}`);
  }
}

export function serveMcp(): void {
  const rl = createInterface({ input: process.stdin });
  rl.on("line", async (line) => {
    if (!line.trim()) return;
    const req = JSON.parse(line) as { id?: number; method: string; params?: { name?: string; arguments?: Record<string, unknown> } };
    const reply = (result: unknown) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: req.id ?? null, result }) + "\n");
    try {
      if (req.method === "initialize") reply({ protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "sealedflap", version: "0.1.0" } });
      else if (req.method === "tools/list") reply({ tools: TOOLS });
      else if (req.method === "tools/call") {
        const out = await call(req.params?.name ?? "", req.params?.arguments ?? {});
        reply({ content: [{ type: "text", text: JSON.stringify(out, null, 2) }] });
      } else if (req.id !== undefined) reply({});
    } catch (e) {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: req.id ?? null, error: { code: -32000, message: String(e) } }) + "\n");
    }
  });
}
