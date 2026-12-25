# SealedFlap

**Privacy-powered fair token launches on Flap (BNB Chain).**

![logo](assets/logo.svg)

Bonding-curve launches are a sniper race: bots watch pending buys, front-run
honest participants, and every bidder's size and intent leak in public.
SealedFlap replaces the race with a **sealed-bid batch auction** in front of a
Flap launch, and holds the creator side to *more* disclosure, not less.

- **Private for participants** — bid amount + limit price are salted SHA-256
  commitments during the window; losing bid sizes never publish.
- **Fair by mechanism** — one uniform clearing price, per-wallet cap enforced
  at clearing, pro-rata fill at the margin, batch order irrelevant. Speed
  buys nothing; splitting bids across one wallet gains nothing.
- **Public for creators** — beneficiary, team wallets, vesting, tax split,
  dev buy: a disclosure manifest anyone can recompute and check.
- **No keys, no launch** — the agent produces a dry-run `Portal.newTokenV6`
  parameter draft and a guardrail verdict. It has no signer and cannot
  launch a token. A human reviews and signs in their own wallet.

> Honest scope: commit-reveal is not ZK. Reveals are public after close and
> bidder addresses are pseudonymous. Settlement in this build is simulated
> and labeled `SIMULATED_SETTLEMENT_NOT_ONCHAIN`. No token was launched, no
> funds moved. See [POC-REPORT.md](POC-REPORT.md) for evidence and gaps.

## Quickstart

```bash
npm install
npm run demo     # live Portal check + preflight + sealed auction + dry-run plan
npm test         # 8 tests
npm run demo:web # http://localhost:4173 — interactive clearing simulator
npm run mcp      # MCP stdio server for AI agents
```

## How it works

```mermaid
flowchart LR
  A[Creator config] --> B[Fair-launch preflight<br/>block / warn / allow]
  B --> C[Disclosure manifest<br/>private vs public vs verifiable]
  D[Bidders] -->|salted hash commitments| E[Sealed batch window]
  E -->|reveal after close| F[Uniform-price clearing<br/>cap + pro-rata]
  F --> G[Dry-run Portal.newTokenV6 plan<br/>human signs, agent cannot]
  H[Flap Portal on BSC] -.->|read-only eth_getCode<br/>allowlisted RPC| B
```

## MCP tools (for AI agents)

| Tool | What it does |
|---|---|
| `portal_status` | Live read-only Flap Portal/VaultPortal code check on BSC (chainId 56 verified, 4-RPC allowlist) |
| `launch_preflight` | Fair-launch guardrails: dev-buy cap, wallet cap, tax caps/split, beneficiary, disclosure score |
| `launch_plan` | Dry-run `newTokenV6` parameter draft incl. vanity suffix (7777 tax / 8888 standard) |
| `auction_simulate` | Commit → reveal → uniform-price clearing, labeled simulated settlement |
| `disclosure_manifest` | What stays private / public / verifiable, with honest limits |

## Guardrails (excerpt)

**Block:** dev buy >5% of raise · per-wallet cap >5% · tax >10%/side (Flap
cap) · tax split ≠ 10000 bps · anonymous tax beneficiary · malformed
name/symbol/metadata.
**Warn:** tax >5% or buy/sell asymmetry >3% · team vesting or LP lock <6
months · anti-farmer window <1h · missing disclosure items · no audit
claimed (say so plainly).

## Flap integration facts (verified 2026-12-25)

- Portal `0xe2cE6ab80874Fa9Fa2aAE65D277Dd6B8e65C9De0`, VaultPortal
  `0x90497450f2a706f1951b5bdda52B4E5d16f34C06` — code present on BSC
  (2,882 bytes each, proxy), checked live at block 141,322,856 via
  `bsc-dataseed1.bnbchain.org`, chainId 56.
- Current entry point `Portal.newTokenV6`, `TOKEN_TAXED_V3` recommended for
  tax tokens; metadata pinned via `https://funcs.flap.sh/api/upload`;
  vanity suffix 7777 (tax) / 8888 (standard). Sources: docs.flap.sh.

## Demo video + testnet rehearsal

- `docs/demo.mp4` — 2-3 min English narration with burned captions
  (real screens/evidence; `docs/demo.srt` sidecar). Rebuild:
  `python3 scripts/build-demo-video.py`.
- BSC testnet (chain 97) commit → reveal → finalize → withdraw rehearsal
  is on-chain: contract
  [`0x34ac55cd37cc89c23911e14402728abcef448d2a`](https://testnet.bscscan.com/address/0x34ac55cd37cc89c23911e14402728abcef448d2a), evidence in
  `docs/testnet-rehearsal.json`, contract in
  `contracts/SealedAuctionRehearsal.sol`, runner
  `scripts/testnet-rehearsal.py`. Rehearsal only — 0.001 tBNB deposit
  fully withdrawn, no token launched. Mainnet settlement remains
  simulated and labeled `SIMULATED_SETTLEMENT_NOT_ONCHAIN`.

## Screenshots

![desktop](assets/screenshot-desktop.png)
![mobile](assets/screenshot-mobile.png)

MIT · Agung Permana (Lyso) · BNB Privacy Hackathon, Flap track
