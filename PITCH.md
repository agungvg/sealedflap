# PITCH — SealedFlap

## One-liner
Sealed-bid batch auctions for Flap launches: participants stay private,
creators disclose more, snipers get nothing.

## Problem
Flap made launching programmable; the launch moment is still a public sniper
race. Bots front-run the first blocks, honest bidders leak size and intent,
whales dominate allocation, and privacy tools too often end up hiding the
creator instead of protecting participants.

## Product
An agent layer in front of Flap's `Portal.newTokenV6`:
1. **Preflight** — fair-launch guardrails with block/warn verdicts and a
   transparency score (dev-buy cap, wallet cap, tax rules, beneficiary).
2. **Sealed batch auction** — salted hash commitments hide amount + limit
   price; uniform-price clearing with per-wallet cap and pro-rata margin.
3. **Disclosure manifest** — private / public / verifiable, hashed and
   recomputable by anyone.
4. **Dry-run launch plan** — exact parameter draft for a human to sign.
   The agent has no signer and cannot launch.

Surfaces: CLI, MCP server (5 tools) for AI agents, mobile-first web
simulator. Live read-only Portal verification on BSC.

## Why it wins the Flap track
The brief literally names **confidential auctions** and **private
fundraising**. SealedFlap is that, with the fairness mechanism (cap,
uniform price, order irrelevance) proven by tests, and the anti-rug
disclosure layer most privacy launches skip.

## GTM
- Launch teams who want a fair, bot-resistant raise without building auction
  infra; agent frameworks that need a safe launch tool (MCP-native).
- Wedge: free preflight + manifest as a trust badge on launch pages;
  paid: hosted auction windows, reveal-bond escrow, privacy-rail routing.
- Distribution: Flap ecosystem listings, launchpad partnerships, agent
  skill registries (Flap already ships agent skills — we are the safety
  layer those skills call before constructing a tx).

## Roadmap
- M1 (now): mechanism + guardrails + MCP/web, simulated settlement labeled.
- M2: on-chain auction contract on BSC testnet → mainnet, reveal bonds.
- M3: privacy-rail bid submission (mixnet routing / private payments),
  anonymous participation credentials.
- M4: privacy-preserving rewards (dividend claims without public linkage).

## Deck outline (7 slides)
1. Title — SealedFlap, sniper race vs sealed batch visual
2. Problem — first-block sniping, leaked intent, whale allocation
3. Mechanism — commit → reveal → uniform clearing (diagram)
4. Fairness proof — cap/pro-rata/order tests, demo numbers
5. Disclosure — private vs public vs verifiable manifest
6. Flap integration — newTokenV6 dry-run, live Portal verification
7. Roadmap + ask — testnet auction, privacy rail, rewards

## Proof points (2026-12-25)
- Live Portal/VaultPortal verification on BSC; 8/8 tests; demo video
  `docs/demo.mp4` with captions.
- BSC testnet rehearsal on-chain (chain 97): commit → reveal → finalize →
  withdraw, contract `0x34ac55cd37cc89c23911e14402728abcef448d2a`, deposit returned, no token
  launched. Mainnet settlement still simulated + labeled — the roadmap
  M2 step is now rehearsed, not just promised.
