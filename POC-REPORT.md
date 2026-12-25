# POC-REPORT — SealedFlap (Flap track)

Date: 2026-12-25. Status: local build, ready for Lyso review.
**Not registered/submitted/pushed/deployed/posted. No token launched (mainnet or otherwise).**

## 1. Track requirements (verified live 2026-12-25)

- BNB Chain Privacy Hackathon, Flap partner track **"Privacy-Powered Token
  Launches"**, prize pool **$5,000**: "Combine Flap's programmable token
  launch infrastructure with privacy technology. Explore confidential
  auctions, private fundraising, anonymous participation or
  privacy-preserving rewards." (bnbchain.org blog, 2026-12-15)
- Submission: 4 links — codebase, app website, X post, video pitch — by
  **15 Jan 2027 23:59 UTC** (= 16 Jan 06:59 WIB). Judging ends 22 Jan 2027.
- Judging is per-track criteria on HackQuest; the Flap-specific rubric was
  not readable from public pages in this lane — **re-check signed-in before
  submit** (same caveat as NEAR/Zama lanes).
- Flap mechanics (docs.flap.sh): `Portal.newTokenV6` unified entry point,
  `TOKEN_TAXED_V3` recommended, tax ≤10%/side, split must sum 100%,
  metadata via `https://funcs.flap.sh/api/upload`, vanity suffix 7777/8888.

## 2. Criteria coverage (above-the-bar mapping)

| Likely criterion | Evidence in repo |
|---|---|
| Privacy tech × Flap infra | Sealed-bid confidential auction (named in track brief) in front of a real `newTokenV6` dry-run plan; Portal verified live on BSC |
| Confidentiality design | Salted commitments hide amount+limit until close; losing sizes unpublished; honest non-ZK scope stated everywhere |
| Fairness / anti-snipe | Uniform price, per-wallet cap, pro-rata margin, order-irrelevance + split-bid tests |
| Creator accountability | Disclosure manifest: private vs public vs verifiable; guardrails block anonymous tax sink / dev-buy dominance |
| Functionality | CLI + MCP (5 tools) + web simulator; `npm run demo` one command |
| UX | Mobile-first web, screenshots desktop+mobile viewed; interactive clearing |
| Readiness / honesty | No signer by construction; simulated settlement labeled; gaps listed §5 |

## 3. Evidence (this session, real)

- Live RPC (allowlist, chainId checked): `bsc-dataseed1.bnbchain.org`,
  chainId 56, block **141,322,856**, Portal + VaultPortal code **2,882
  bytes** each. Earlier same-session check: block 141,322,393, same code
  sizes via `bsc-dataseed.bnbchain.org`.
- `npm run typecheck` clean (strict). `npm test` **8/8 pass**: commitment
  tamper fails, uniform clearing + whale cap + order irrelevance, invalid
  reveal rejected, same-wallet split gains nothing, guardrail blocks,
  dry-run plan shape, RPC allowlist exact.
- Demo (`examples/demo-output.txt`): sample preflight **warn, score 88**
  (metadata CID + no-audit gaps named); block example fires dev-buy 40% +
  wallet-cap 50%; auction clears 3 BNB at 0.25 BNB/1M, whale 5→1.2 filled,
  marginal bids pro-rata (0.356/0.444), low bid rejected.
- MCP stdio smoke: initialize + tools/list OK (5 tools).
- Screenshots PNG desktop 1280 + mobile 390, mobile viewed — clean, table
  fits, no overflow.
- Secret-grep clean (no keys/seeds/64-hex secrets in src/test/web/scripts/docs).

## 4. Threat model

- **Sniper/front-runner:** no pending-buy visibility during commit window;
  batch clearing removes speed advantage. Residual: reveal-phase griefing
  (non-reveal) — mitigated in production by reveal bond/slashing (roadmap).
- **Whale domination:** per-wallet cap at clearing; split-bid merging.
  Residual: multi-wallet Sybil — cap raises cost, does not eliminate;
  stated plainly, no identity claim.
- **Creator rug:** guardrails + manifest make tax sink, dev buy, vesting,
  LP lock explicit pre-launch; block verdicts are machine-checkable.
- **Privacy overclaim:** commit-reveal ≠ ZK; addresses pseudonymous;
  network metadata needs a privacy rail (mixnet/private-payments
  integration is roadmap, not claimed).
- **Agent safety:** no signer, no keys, read-only RPC allowlist with
  chainId verification — agent cannot launch or move funds even if prompted.

## 5. Gaps before submit (need Lyso tap / external)

1. Publish repo + deploy web (Vercel-ready) + X post + video pitch.
2. Re-check Flap rubric signed-in on HackQuest.
3. Optional strengthening: BSC testnet rehearsal of auction contract
   (commit/reveal/clearing on-chain) — needs tBNB faucet + tap; metadata
   CID via Flap upload API for a demo config (no launch).
4. Reveal-bond + privacy-rail integration = roadmap, not in this build.

## 6. Verification log

- typecheck clean, tests 8/8, demo + MCP smoke above.
- Secret-grep over src/test/web/docs: run at handoff, result in report.

## 7. Update — demo video + testnet rehearsal (2026-12-25)
- `docs/demo.mp4`: English TTS + burned captions (+ `docs/demo.srt`),
  real screenshots/evidence frames, frame-checked as PNG.
- BSC testnet (chain 97) rehearsal EXECUTED: contract
  `0x34ac55cd37cc89c23911e14402728abcef448d2a`; deploy `0x3e11aacbae582f6df67040da519a3929dc714c29b18f0bef62dd2c675e35cd65`; commit
  `0xc8659f3bd5e33e03588d2d9fdc2847819d775bfe52571d4aa87a5b23e0dd31e4`; reveal `0x9cb910f731df27193f6e685875787e98bc68ad5e77ef66c7bd6443d6bfa9e5c5`; finalize
  `0x0fd56542f0d103102c54ae104512d7609d556c39b268fafd9e3047dec0a3f75d`; withdraw `0xdc2bfd9c0ef4ec03f11f60bbec5e64a1ec437eebf2002bdb3807fd6d491c114f`. 0.001 tBNB deposit
  fully withdrawn (gas only spent). Explorer: https://testnet.bscscan.com/address/0x34ac55cd37cc89c23911e14402728abcef448d2a
  Rehearsal only — no token launched; mainnet settlement label unchanged
  (`SIMULATED_SETTLEMENT_NOT_ONCHAIN`).
- `SUBMISSION-DRAFT.md`: 249-char description, 4 link placeholders,
  5-post X thread (each ≤280 chars, counts verified).
- Still gated on Lyso tap: publish repo, deploy web, post X, submit.
