# Verification Status

> A record of **what was actually executed**, in which environment, and what
> could not be executed and why. A green check here means the command was run
> and its exit status was inspected — not that it was assumed.

**Pass date:** 2026-12-15 (supersedes the 2026-12-13 pass) **Environment:**
Linux container (x86_64), Docker available, Stellar Testnet read-only access.

## Toolchain in this environment

| Tool        | Version here     | Notes                                                                             |
| ----------- | ---------------- | --------------------------------------------------------------------------------- |
| Node.js     | v24.22.2         | npm 11.19.1                                                                       |
| Rust        | 1.91.0 (default) | pinned by the Contracts CI                                                        |
| stellar CLI | not installed    | deployment docs require 25.2.0+; release WASM builds use `scripts/build-wasm.mjs` |
| cargo-audit | 0.23.0           | installed; `cargo audit` run with policy in `.cargo/audit.toml`                   |
| Docker      | 29.9.2           | daemon reachable; no cluster configured                                           |
| kubectl     | not run          | no cluster credentials in this environment                                        |

## Executed and passing (2026-12-15)

| Repository     | Command                                                                      | Result                                                                                   |
| -------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Contracts      | `cargo test --workspace --locked`                                            | ✅ **130 passed, 0 failed** across 9 test crates                                         |
| Contracts      | `cargo clippy --workspace --all-targets --locked -- -D warnings`             | ✅ exit 0                                                                                |
| Contracts      | `cargo fmt --all -- --check`                                                 | ✅ exit 0                                                                                |
| Contracts      | `node scripts/build-wasm.mjs`                                                | ✅ 8 WASM artifacts (path-remapped release build, spec-shaking env set)                  |
| Contracts      | `node scripts/check-source-build.mjs`                                        | ✅ 8/8 local WASM hashes match `verification/source-build.json` (hashes re-recorded)     |
| Contracts      | `cargo audit`                                                                | ✅ exit 0 — 15 allowed warnings; 2 host-only advisories ignored in `.cargo/audit.toml`   |
| Contracts      | `npx hardhat test`                                                           | ✅ **22 passing** after dependency overrides                                             |
| Contracts      | `npm audit --audit-level=high`                                               | ✅ exit 0 — **0 high/critical**, 46 low/moderate (Hardhat dev toolchain)                 |
| Contracts      | `node scripts/verify-deployments.mjs`                                        | ⚠️ 7/7 IDs resolve on Testnet; **0/6 WASM hashes match** (parity not claimed)            |
| Backend        | `npm run typecheck`                                                          | ✅ all workspaces                                                                        |
| Backend        | `npm run lint`                                                               | ✅ 0 errors, 0 warnings                                                                  |
| Backend        | `npm run format:check`                                                       | ✅ clean                                                                                 |
| Backend        | `npm test`                                                                   | ✅ **167 tests** (api 41, indexer 57, bridge 56, notification 6, relayer 1, analytics 6) |
| Backend        | `npm run build`                                                              | ✅ all workspaces                                                                        |
| Backend        | `npm audit --audit-level=high`                                               | ✅ exit 0 — **0 high/critical**, 15 moderate                                             |
| Backend        | `docker build -f docker/api.Dockerfile`                                      | ✅ image builds                                                                          |
| SDK            | `npm test`                                                                   | ✅ **29 tests**                                                                          |
| SDK            | `npm run typecheck && npm run lint && npm run format:check && npm run build` | ✅ all pass                                                                              |
| SDK            | `npm pack`                                                                   | ✅ `stellarpay-sdk-0.3.0.tgz` (13.2 kB)                                                  |
| SDK            | `npm audit --audit-level=high`                                               | ✅ exit 0 — **0 high/critical**, 5 moderate                                              |
| Frontend       | `npm run typecheck && npm run lint && npm run format:check`                  | ✅ exit 0                                                                                |
| Frontend       | `npm test`                                                                   | ✅ **36 tests** (Vitest 5 / Vite 8)                                                      |
| Frontend       | `npm run build`                                                              | ✅ Next.js 16.5.1, 8 routes prerendered                                                  |
| Frontend       | `npm audit --audit-level=high`                                               | ✅ **0 vulnerabilities**                                                                 |
| Infrastructure | `npm run validate`                                                           | ✅ 21 YAML files, 41 documents, 3 JSON files, 0 problems; alert copies match             |
| Infrastructure | `npm run format:check`                                                       | ✅ clean                                                                                 |
| Infrastructure | `npm run check:compose`                                                      | ✅ both Compose files interpolate                                                        |
| Infrastructure | `npm audit --audit-level=high`                                               | ✅ exit 0                                                                                |
| Documentation  | `npm run check:links`                                                        | ✅ 164 links in 46 files, 0 problems                                                     |
| Documentation  | `npm run format:check`                                                       | ✅ clean                                                                                 |

### Repository hardening added in source (2026-12-13)

These changes are committed in their repositories but **not yet active on
GitHub** until pushed and enabled in repository settings:

| Area              | Change                                                                                                         |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| Dependency update | Dependabot config for all six repositories (npm, Cargo, Docker, GitHub Actions as applicable)                  |
| Static analysis   | CodeQL for Backend, SDK and Contracts (Rust + TypeScript); Frontend already had it                             |
| Audit gates       | SDK, Contracts EVM and Documentation audits now fail on high/critical instead of being advisory                |
| Disclosure        | `SECURITY.md` and `CODE_OF_CONDUCT.md` added to every repository                                               |
| Monitoring        | Availability, bridge quorum/release, relayer backlog, indexer/reconcile and API latency alerts added           |
| Alert drift guard | `npm run validate` now fails if the Kubernetes alert ConfigMap differs from `monitoring/prometheus/alerts.yml` |
| Release process   | [`release-checklist.md`](release-checklist.md) documents parity, bridge, hosting, audit and branch gates       |

Branch protection, secret scanning, push protection, private vulnerability
reporting and the first GitHub Actions run still require an authorized GitHub
session; see [`release-checklist.md`](release-checklist.md) Gate 5.

### Contract test breakdown

`cargo test --workspace --locked` totals **130** tests: `lending_controller` 33,
integration 30, `liquidation` 20, `lending_pool` 18, `oracle` 11,
`collateral_vault` 7, `wrapped_asset` 7, `rewards` 3, `governance` 1. The
liquidation crate includes the threshold-fix regressions (R-3, R-4, R-8, R-11);
the lending pool includes the aggregate multi-asset withdrawal regression. The
count is the measured output of the 2026-12-15 run.

### Source ↔ deployment parity

`verify-deployments.mjs` confirms every deployed contract ID still resolves on
Testnet, but the installed WASM was built with `soroban-sdk 27.0.6` while the
source pins `soroban-sdk 29.0.1`. Result:

```
WASM: 0/6 deployed contracts match the local build.
Deployed code differs from this working tree — redeploy before claiming parity.
```

Reproducible source-build hashes are recorded in
`StellarPay-Contracts/verification/source-build.json` and checked in CI. They
describe the **current source**, not the live deployment. A manual `parity.yml`
workflow re-runs the comparison; no redeploy was performed.

## Not executed here — and exactly why

| Check                                             | Blocker                                                   | How to run it                                                  |
| ------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------- |
| Testnet contract redeploy                         | needs the 2026-11-04 admin secret key and authorization   | `StellarPay-Contracts/scripts/deploy-testnet.mjs`              |
| Live supply/borrow/repay against current source   | deployed code is older; no redeploy performed             | redeploy, then `scripts/e2e-testnet.mjs`                       |
| Slither static analysis                           | `slither-analyzer` not installed                          | `pipx install slither-analyzer && slither …`                   |
| Full Docker Compose stack boot                    | image builds work, but bridge needs attester keys         | `npm run stack:up` after setting `ATTESTER_KEYS`               |
| Kubernetes apply                                  | no cluster, no `KUBE_CONFIG`, placeholder ingress hosts   | provision a cluster and the Secrets listed in the infra README |
| Hosted dashboard / API                            | no hosting account or DNS control; no deployment was made | deploy the Frontend and Backend repositories                   |
| Independent security audit                        | requires a third-party auditor; **none has been engaged** | see [`SECURITY.md`](SECURITY.md)                               |
| Browser walkthrough with Freighter                | no browser/Freighter session in this container            | run `npm run dev` and connect Freighter on Testnet             |
| Live 2-of-3 `wrap` with real attestations         | bridge is not deployed on Testnet                         | requires an EVM deployment and funded keys                     |
| GitHub security settings                          | token was revoked after use; no settings were changed     | re-authenticate and apply `release-checklist.md` Gate 5        |
| CodeQL / CI runs on GitHub                        | workflows added locally; GitHub Actions has not run them  | push, then confirm the first green run and required checks     |
| Indexer/reconciler against live contract activity | requires Postgres and a populated event stream            | start the backend stack, index events, run the reconciler      |

### Dependency advisories (2026-12-15)

Safe, non-breaking fixes were applied, and the suites were re-run after each
change.

| Repository | Result                                                                                                                                                                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Backend    | **0 high/critical.** 15 moderate in dev tooling (`testcontainers`, `jayson`/`stream-json`, ESLint). CI now fails on high/critical.                                                                                                                                                                           |
| SDK        | **0 high/critical.** 5 moderate in the Vitest/ESLint dev chain. `ws` under `ethers` forced to `^8.23.2` via `overrides`.                                                                                                                                                                                     |
| Frontend   | **0 vulnerabilities.** Next 16.5.1 / React 19.3.1; `ws` and `postcss` pinned via `overrides`.                                                                                                                                                                                                                |
| Contracts  | **0 high/critical** (npm: 46 low/moderate in the Hardhat dev toolchain; `ws`, `lodash`, `serialize-javascript` and `tmp` overridden). `cargo audit`: exit 0, 15 allowed warnings, 2 advisories ignored via `.cargo/audit.toml` (host/test-only transitives of `soroban-sdk 29.0.1`, not compiled into WASM). |

`ws` is overridden to a patched version under `ethers` in the Backend and SDK;
Contracts also overrides `ws`, `lodash`, `serialize-javascript` and `tmp` after
`npm audit fix` removed the critical findings. The remaining moderate findings
have no non-breaking fix and are not reachable from a deployed runtime path
(they are build/test tooling or unused Solana watcher code). No high/critical
advisory is knowingly left unaddressed.

## Summary of changes verified in source

1. **Custody and accounting.** Lending pool pulls/pushes SAC tokens on
   supply/withdraw/borrow/repay; collateral vault and liquidation move real
   tokens; tests assert balance deltas, share math and double-withdraw
   rejection. **Deployed code predates this; not live on Testnet.**
2. **Soroban SDK 29.0.1.** The workspace builds and tests against the pinned
   SDK. Release WASM builds reproducibly with the documented
   `SOROBAN_SDK_BUILD_SYSTEM_SUPPORTS_SPEC_SHAKING_V2=1` bypass; hashes are
   recorded. **Deployed WASM is older (27.0.6).**
3. **Liquidation/oracle hardening.** Liquidation prices debt and collateral via
   the oracle, validates config bounds and covers boundary/bad-debt cases;
   oracle rejects stale/zero/out-of-band prices. **Deployed code predates
   this.**
4. **Backend on-chain reads.** Positions, health factor, markets and stats are
   read from Soroban (oracle-priced, 1e7-scaled USD); failures return 502
   instead of fabricated data. Auth, rate limiting, idempotency and WebSocket
   streaming are covered by 167 tests; the six X-4 values are checked against a
   mocked Soroban RPC with 1-unit divergence detection.
5. **Bridge safety.** The EVM release path requires EIP-712 threshold
   signatures, checks on-chain replay state, waits for confirmations, and stays
   disabled unless bridge, token, relayer key and attestations are configured. A
   zero placeholder bridge/token now explicitly keeps a chain disabled.
6. **SDK 0.3.0.** Explicit `supplyLiquidity` / `withdrawLiquidity` /
   `supplyCollateral` / `withdrawCollateral` methods alongside deprecated
   aliases, manifest-based defaults, 29 tests (including wrap lock payload/fresh
   salt and unwrap 32-byte payloads), packaged tarball. Not published to npm.
7. **Frontend.** Next.js 16.5.1 / React 19.3.1, Vitest 5, 36 tests (including
   bridge form and wallet states), 0 audit vulnerabilities, vendored SDK 0.3.0,
   and a Docker build that forwards every `NEXT_PUBLIC_*` value as a build arg
   (they are inlined at build time).
8. **Infrastructure.** Probes, PodDisruptionBudgets and HPAs for the
   multi-replica services, attester keys mounted from a Kubernetes Secret,
   pinned image tags, Compose validation, and an audit gate. `terraform/`
   remains an explicit placeholder.
9. **Oracle USD units.** The deployed oracle is seeded with 1e7-scaled USD
   prices; the backend divides by `1e7`. Contract comments and test seeds use
   the same convention.
10. **`assets()` fallback.** The deployed pool predates the `assets()` view; the
    SDK and API fall back to the configured asset list.
11. **Stellar SDK upgrade.** API, relayer, indexer, bridge and SDK use
    `@stellar/stellar-sdk` 16.x, which parses current Soroban RPC responses.
12. **Repository hardening.** Dependabot, CodeQL, blocking audit gates,
    `SECURITY.md`, `CODE_OF_CONDUCT.md`, expanded alerts and a release checklist
    were added. Repository settings and the first GitHub Actions run are still
    pending an authorized session.

## Critical remaining blockers

| Blocker                        | Priority | Action needed                                                                |
| ------------------------------ | -------- | ---------------------------------------------------------------------------- |
| Deployed contracts ≠ source    | High     | Redeploy with the admin key; then re-run parity and E2E checks               |
| No EVM bridge deployment       | Medium   | Deploy `Bridge.sol` and run an attester set; keep the UI disabled until then |
| No hosted dashboard/API        | Medium   | Hosting account + DNS control                                                |
| No external audit              | High     | Engage an auditor; nothing here claims otherwise                             |
| Bridge integration unexercised | Medium   | Requires the EVM deployment above                                            |

## Evidence

- Contract source-build hashes:
  `StellarPay-Contracts/verification/source-build.json`
- Deployment hashes and commands: `DEPLOYMENTS.md`
- Test output: commands in the table above, executed 2026-12-15
- Historical live run: `verification/testnet-e2e-2026-11-04.md` and `.json`
  (executed against the 2026-11-04 deployment, pre-fix)
