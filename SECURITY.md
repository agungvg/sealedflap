# SECURITY

- No signer, no private keys, no funds: this software cannot launch a token
  or move assets. Launch plans are dry-run drafts for a human wallet.
- Network access is read-only JSON-RPC to a 4-endpoint allowlist with
  chainId verification (56); any other endpoint is refused in code.
- Commitments are salted SHA-256; salts are generated per bid and never
  logged by the CLI demo beyond the reveal the user provides.
- Report issues via GitHub issues on the public repo once published.
