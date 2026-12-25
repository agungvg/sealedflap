# SUBMISSION-DRAFT — SealedFlap (BNB Privacy Hackathon, Flap track)

Status: DRAFT for Lyso review. Repo published and web deployed
2026-12-25 (Lyso approved); X post, video upload, and submission NOT
done yet. Deadline 15 Jan 2027 23:59 UTC.

## Project name

SealedFlap

## Description (≤300 chars)

```
Sealed-bid batch auctions for fair Flap token launches on BNB Chain: bids stay hidden as salted hash commitments, everyone clears at one uniform price with per-wallet caps, creators disclose more via a verifiable manifest. No signer, no sniper race.
```

Character count: 249 / 300.

## Links

1. Codebase: https://github.com/agungvg/sealedflap
2. App website: https://sealedflap.vercel.app
3. X post: `<TODO: X thread URL>`
4. Video pitch: `<TODO: demo.mp4 public URL>`

## What it is

An agent layer in front of Flap's `Portal.newTokenV6`:

- **Private for participants** — bid amount + limit price are salted
  SHA-256 commitments during the window; losing bid sizes never publish.
- **Fair by mechanism** — uniform clearing price, per-wallet cap at
  clearing, pro-rata fill at the margin, batch order irrelevant.
- **Public for creators** — beneficiary, team wallets, vesting, tax split,
  dev buy in a disclosure manifest anyone can recompute.
- **No keys, no launch** — dry-run parameter draft + guardrail verdict
  only; a human reviews and signs in their own wallet.

Surfaces: CLI (`npm run demo`), MCP server (5 tools), mobile-first web
simulator. Live read-only Flap Portal verification on BSC.

## Evidence

- Live Portal/VaultPortal code check on BSC (chainId 56, allowlisted RPC).
- 8/8 tests: commitment tamper, uniform clearing + whale cap, order
  irrelevance, split-bid gains nothing, guardrail blocks, plan shape.
- BSC testnet (chain 97) commit → reveal → finalize → withdraw rehearsal:
  see `docs/testnet-rehearsal.json` (rehearsal only, deposit withdrawn).
- Demo video: `docs/demo.mp4` (English narration + burned captions).

## Honest scope

Commit-reveal is not ZK. Reveals are public after close; bidder addresses
are pseudonymous; network metadata needs a privacy rail (roadmap).
Mainnet settlement in this build is simulated and labeled
`SIMULATED_SETTLEMENT_NOT_ONCHAIN`. No token was launched, no funds moved
on mainnet.

## X thread (each post ≤280 chars)

1/
```
Flap launches are a sniper race: bots front-run block one, honest bidders leak size + intent in public.

SealedFlap replaces the race with a sealed-bid batch auction. Participants stay private, creators disclose more, speed buys nothing. 🧵
```
(239 chars)

2/
```
How it works: bids enter as salted hash commitments — amount + limit price hidden during the window. After close, reveals clear at ONE uniform price, per-wallet cap enforced, pro-rata at the margin. Splitting bids gains nothing.
```
(228 chars)

3/
```
Privacy for participants, accountability for creators: beneficiary, team wallets, vesting, tax split and dev buy go in a disclosure manifest anyone can recompute. Guardrails block dev-buy dominance and anonymous tax sinks.
```
(222 chars)

4/
```
The agent has no signer and cannot launch. It verifies Flap's Portal live on BSC (read-only), runs fair-launch preflight, and drafts the Portal.newTokenV6 parameters for a human to sign. CLI + MCP (5 tools) + web simulator.
```
(223 chars)

5/
```
Honest scope: commit-reveal is not ZK, reveals are public after close, mainnet settlement here is simulated + labeled. BSC testnet commit→reveal→finalize rehearsal is on-chain. No token launched.

Repo: https://github.com/agungvg/sealedflap
Demo: https://sealedflap.vercel.app
```
(276 chars)
