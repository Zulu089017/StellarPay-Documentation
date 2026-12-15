# Release and Credibility Checklist

> Use this before a public demo, an SCF milestone claim, or any mainnet plan.
> The local test suites passing is **not** sufficient: deployment, parity,
> bridge operation, hosting, and audit are separate gates.

## Current status (2026-12-13)

| Gate                       | Status                                                       |
| -------------------------- | ------------------------------------------------------------ |
| Local tests and builds     | Passing (130 Rust, 22 EVM, 164 backend, 27 SDK, 28 frontend) |
| Source ↔ Testnet parity    | **Failing** — deployed WASM predates the source (0/6 hashes) |
| EVM bridge deployment      | **Not deployed**                                             |
| Hosted dashboard/API       | **Not deployed**                                             |
| Independent security audit | **Not engaged**                                              |
| CI security scans          | Workflows added; must run green on GitHub                    |
| Branch protection          | Not applied; apply after the first green CI run              |

Do not describe the project as “audited”, “mainnet-ready”, or “live on the
latest source” until the relevant gate below is complete and evidenced.

## Gate 1 — Redeploy contracts and prove parity

Prerequisites: the Testnet admin key in a secret manager or environment
variable, explicit authorization to redeploy, and a funded Testnet account.
**Never commit or paste the key.**

From `StellarPay-Contracts`:

```bash
# 1. Build the current source reproducibly.
SOROBAN_SDK_BUILD_SYSTEM_SUPPORTS_SPEC_SHAKING_V2=1 \
  cargo build --workspace --locked --target wasm32v1-none --release

# 2. Deploy with the admin key supplied through the environment.
#    STELLAR_ADMIN_SECRET, STELLAR_ATTESTER_A_SECRET, etc. are read by the script.
npm run deploy:testnet

# 3. Rebuild and compare until every deployed contract matches.
npm run verify -- --wasm-dir target/wasm32v1-none/release --strict

# 4. Run the real lending flow.
npm run e2e:testnet
```

Record transaction hashes, ledgers, and the final matching count in
[`DEPLOYMENTS.md`](DEPLOYMENTS.md) and
[`verification-status.md`](verification-status.md).

**Exit criteria:** `verify-deployments.mjs --strict` exits 0, and the E2E supply
→ borrow → repay → liquidation flow is documented with transaction hashes.

## Gate 2 — Deploy and exercise the EVM bridge

1. Deploy `Bridge.sol` to a chosen EVM testnet (Sepolia or Amoy).
2. Configure the bridge address, wrapped-token address, relayer key, and a real
   2-of-3 attester set. Keep the UI disabled until all four are configured.
3. Run the live lock → attest → mint → supply → borrow → liquidate walkthrough
   in [`e2e-testnet-flow.md`](e2e-testnet-flow.md).
4. Record both directions: EVM lock → Stellar mint and Stellar unwrap → EVM
   release. Verify replay rejection and threshold rejection.

**Exit criteria:** a documented end-to-end wrap and unwrap with real
attestations, plus explorer links. Until then, bridge operations stay disabled
and no placeholder address is enabled.

## Gate 3 — Host the demo on a controlled domain

1. Deploy the API and frontend with production-like environment variables.
2. Use a domain the project controls, with DNS and TLS. Do not point at
   `app.spg.xyz` or `api.spg.xyz` until those records exist.
3. Add a visible “Stellar Testnet — unaudited, no real assets” banner.
4. Smoke-test from a clean browser with Freighter:
   - wrong network,
   - rejected wallet signature,
   - pending/failed transaction,
   - API/WebSocket reconnect,
   - empty and error states.

**Exit criteria:** a public URL, a recorded walkthrough, and no secrets in the
client bundle.

## Gate 4 — Independent audit and disclosure

1. Engage an independent auditor and publish the scope.
2. Fix or explicitly accept every finding; document the disposition.
3. Publish the report and a remediation commit.
4. Enable GitHub private vulnerability reporting on every repository.
5. Launch the bug bounty only after the audit report is public.

**Exit criteria:** a public audit report and a documented remediation status. No
internal review substitutes for this gate.

## Gate 5 — Repository and CI settings

Apply these in each of the six repositories:

- Enable **Dependabot alerts** and **security updates**.
- Enable **secret scanning** and **push protection**.
- Confirm **CodeQL** runs on every push and weekly.
- Require pull requests before merging to `main`.
- Block force pushes and branch deletion.
- Require conversation resolution.
- Require the CI and CodeQL checks after the first green run.

Branch protection via the GitHub UI is preferred because check names differ per
repository. If using the API, select the real check names shown in the Actions
tab; do not guess:

```bash
gh api -X PUT repos/Zulu089017/StellarPay-Frontend/branches/main/protection \
  -H "Accept: application/vnd.github+json" \
  --input - <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["Typecheck, lint, test, build", "Dependency audit"]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "required_approving_review_count": 0,
    "dismiss_stale_reviews": true
  },
  "restrictions": null,
  "required_conversation_resolution": true,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
```

Raise the approval count to 1 when a second trusted reviewer is available. Apply
the same policy to the other five repositories with their own check names.

**Exit criteria:** a screenshot or API response showing the protection enabled
and the required checks selected.

## Gate 6 — Evidence and communication

- Re-run the local gates and record the date and output in
  [`verification-status.md`](verification-status.md).
- Update [`DEPLOYMENTS.md`](DEPLOYMENTS.md) with addresses, ledgers, and hashes.
- Update [`CHANGELOG.md`](CHANGELOG.md) and release tags.
- Re-check [`COMMUNITY.md`](COMMUNITY.md) claims before posting.
- Keep the “testnet, unaudited, bridge disabled” language until each gate
  closes.

## Go / no-go

| Claim                             | Allowed when                               |
| --------------------------------- | ------------------------------------------ |
| “Deployed contracts match source” | Gate 1 passes with `--strict`              |
| “Cross-chain bridge works”        | Gate 2 has live wrap and unwrap evidence   |
| “Public demo available”           | Gate 3 has a controlled-domain URL         |
| “Audited”                         | Gate 4 report and remediation are public   |
| “Mainnet-ready”                   | All gates, plus key custody and monitoring |
