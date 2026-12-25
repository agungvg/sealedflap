/**
 * Read-only Flap Portal verification on BNB Chain.
 * Addresses from Flap docs / official registry references; verified live by
 * eth_getCode (code present) — we never sign or send anything.
 * RPC allowlist only (Lyso standing rule): fast AND safe, chainId checked.
 */
export const FLAP_BSC = {
  chainId: 56,
  portal: "0xe2cE6ab80874Fa9Fa2aAE65D277Dd6B8e65C9De0",
  vaultPortal: "0x90497450f2a706f1951b5bdda52B4E5d16f34C06",
} as const;

export const RPC_ALLOWLIST = [
  "https://bsc-dataseed1.bnbchain.org",
  "https://bsc-dataseed2.bnbchain.org",
  "https://bsc-rpc.publicnode.com",
  "https://bsc-dataseed.bnbchain.org",
] as const;

async function rpc(url: string, method: string, params: unknown[]): Promise<string> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(12_000),
  });
  const json = (await res.json()) as { result?: string; error?: { message: string } };
  if (!json.result) throw new Error(json.error?.message ?? "rpc error");
  return json.result;
}

export interface PortalStatus {
  rpc: string; chainId: number; blockNumber: number;
  portalCodeBytes: number; vaultPortalCodeBytes: number; checkedAt: string;
}

export async function portalStatus(): Promise<PortalStatus> {
  let lastErr: unknown;
  for (const url of RPC_ALLOWLIST) {
    try {
      const chainId = parseInt(await rpc(url, "eth_chainId", []), 16);
      if (chainId !== FLAP_BSC.chainId) throw new Error(`chainId ${chainId} != 56, refusing endpoint`);
      const blockNumber = parseInt(await rpc(url, "eth_blockNumber", []), 16);
      const codeBytes = async (a: string) => ((((await rpc(url, "eth_getCode", [a, "latest"])).length - 2) / 2) | 0);
      return {
        rpc: url, chainId, blockNumber,
        portalCodeBytes: await codeBytes(FLAP_BSC.portal),
        vaultPortalCodeBytes: await codeBytes(FLAP_BSC.vaultPortal),
        checkedAt: new Date().toISOString(),
      };
    } catch (e) { lastErr = e; }
  }
  throw new Error(`all allowlisted RPCs failed: ${String(lastErr)}`);
}
