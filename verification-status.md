# Verification Status

> A record of **what was actually executed**, in which environment, and what
> could not be executed and why. A green check here means the command was run
> and its exit status was inspected — not that it was assumed.

**Pass date:** 2026-12-12 **Environment:** Linux container (x86_64), Docker
available, Stellar Testnet read-only access.

## Toolchain in this environment

| Tool        | Version here     | Notes                                      |
| ----------- | ---------------- | ------------------------------------------ |
| Node.js     | v24.22.2         | npm 11.19.1                                |
| Rust        | 1.91.0 (default) | `stable` toolchain is 1.100.1              |
| stellar CLI | 25.2.0           | required by `soroban-sdk 29`               |
| Docker      | 29.9.2           | daemon reachable; no cluster configured    |
| kubectl     | not run          | no cluster credentials in this environment |

## Executed and passing (2026-12-12)

| Repository     | Command                                            | Result                                                                   |
| -------------- | -------------------------------------------------- | ------------------------------------------------------------------------ |
| Contracts      | `cargo test --workspace`                           | ✅ **132 passed, 0 failed** across 9 test binaries                       |
| Contracts      | `cargo clippy --workspace -- -D warnings`          | ✅ exit 0                                                                |
| Contracts      | `cargo fmt --all -- --check`                       | ✅ exit 0                                                                |
| Contracts      | `stellar contract build` (stable 1.100.1)          | ✅ 6 WASM artifacts built                                                |
| Contracts      | `npx hardhat test`                                 | ✅ **17 passing**                                                        |
| Contracts      | `node scripts/verify-deployments.mjs --wasm-dir …` | ⚠️ 7/7 IDs resolve; **0/6 WASM hashes match** (parity broken)            |
| Backend        | `npm run typecheck`                                | ✅ all workspaces                                                        |
| Backend        | `npm run lint`                                     | ✅ 0 errors, 0 warnings                                                  |
| Backend        | `npm test`                                         | ✅ **152 tests** (api 39, indexer 57, bridge 52, relayer 1, analytics 3) |
| Backend        | `npm run build`                                    | ✅ all workspaces                                                        |
| SDK            | `npm test`                                         | ✅ **18 tests**                                                          |
| SDK            | `npm run build`, `npm pack`                        | ✅ `stellarpay-sdk-0.2.0.tgz` (10.8 kB)                                  |
| Frontend       | `npm run typecheck`                                | ✅ exit 0                                                                |
| Frontend       | `npm run lint`                                     | ✅ no ESLint warnings or errors                                          |
| Frontend       | `npm test`                                         | ✅ **3 tests**                                                           |
| Frontend       | `npm run build`                                    | ✅ 8 routes prerendered                                                  |
| Infrastructure | `npm run validate`                                 | ✅ 18 YAML files, 32 documents, 3 JSON files, 0 problems                 |
| Infrastructure | `npm run format:check`                             | ✅ clean                                                                 |
| Infrastructure | `docker compose config`                            | ✅ both Compose files interpolate                                        |
| Documentation  | `npm run check:links` / `npm run format:check`     | ✅ 150 links, 0 problems / formatting clean                              |
| Backend        | `npm audit --omit=dev`                             | ⚠️ 4 high, 3 moderate — see dependency advisories below                  |
| SDK            | `npm audit --omit=dev`                             | ⚠️ 2 high (ethers/ws) — axios and follow-redirects were fixed            |
| Frontend       | `npm audit --omit=dev`                             | ⚠️ 1 critical (Next 14), 4 high — fix requires Next 16 + React 19        |

### Contract test breakdown

`cargo test --workspace` totals 132 tests. The liquidation crate includes the
regression tests for the threshold fix (R-3, R-4, R-8, R-9).

### Source ↔ deployment parity

`verify-deployments.mjs` confirms every deployed contract ID still resolves on
Testnet, but the installed WASM was built with `soroban-sdk 27.0.6` while the
source pins `soroban-sdk 29.0.1`. Result:

```
WASM: 0/6 deployed contracts match the local build.
Deployed code differs from this working tree — redeploy before claiming parity.
```

The liquidation threshold fix and the SDK 29 upgrade exist in source and pass
tests, but they are **not live on Testnet**. No redeploy was performed; it needs
the admin key and explicit authorization.

## Not executed here — and exactly why

| Check                                             | Blocker                                                      | How to run it                                                  |
| ------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------- |
| Testnet contract redeploy                         | needs the 2026-11-04 admin secret key and authorization      | `contracts/scripts/deploy-testnet.mjs` with the admin key      |
| Live supply/borrow/repay against current source   | deployed code is older; no redeploy performed                | redeploy, then `contracts/scripts/e2e-testnet.mjs`             |
| `cargo audit` / RustSec advisory scan             | `cargo-audit` is not installed and was not added             | `cargo install cargo-audit && cargo audit`                     |
| Slither static analysis                           | `slither-analyzer` not installed                             | `pipx install slither-analyzer && slither …`                   |
| Full Docker Compose stack boot                    | images would need to be built; bridge requires attester keys | `npm run stack:up` after setting `ATTESTER_KEYS`               |
| Kubernetes apply                                  | no cluster, no `KUBE_CONFIG`, placeholder ingress hosts      | provision a cluster and the Secrets listed in the infra README |
| Hosted dashboard / API                            | no hosting account or DNS control; no deployment was made    | deploy the Frontend and Backend repositories                   |
| Independent security audit                        | requires a third-party auditor; **none has been engaged**    | see [`SECURITY.md`](SECURITY.md)                               |
| Browser walkthrough with Freighter                | no browser/freighter session in this container               | run `npm run dev` and connect Freighter on Testnet             |
| Live 2-of-3 `wrap` with real attestations         | bridge is not deployed on Testnet                            | would require an EVM deployment and funded keys                |
| Indexer/reconciler against live contract activity | requires Postgres and a populated event stream               | start the backend stack, index events, run the reconciler      |

### Dependency advisories (2026-12-12)

`npm audit --omit=dev` was run in the Backend, SDK and Frontend repositories.
Safe in-range fixes were applied where possible, then the full suites were
re-run (results above).

| Repository | Resolved in this pass                                                                                                                                     | Remaining (no non-breaking fix)                                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend    | zod 3 → 4.6.7 (high DoS advisory); `@stellar/stellar-sdk` 12 → 16.4.1 in the API and relayer (fixes live Soroban RPC parsing and removes the `toml` high) | 2 high: `ethers@6.17` pins `ws@8.21.0` (patched `ws` exists but ethers pins it exactly); 4 moderate in the unused Solana watcher's `jayson`/`stream-json`/`uuid` chain |
| SDK        | axios, follow-redirects (high)                                                                                                                            | 2 high: `ethers`→`ws` (no patched ws available)                                                                                                                        |
| Frontend   | —                                                                                                                                                         | 1 critical: Next 14 advisories (fix requires Next 16 + React 19); 4 high: `ethers`/`ws`, postcss under Next                                                            |

The Next.js upgrade is a framework major (React 19, async request APIs, lint
changes) and was **not** attempted in this pass; the dashboard is not hosted, so
there is no public attack surface today. `cargo audit` was not run because the
tool is not installed.

## Summary of changes verified in source

1. **Liquidation threshold fix.** Liquidation uses the vault's liquidation
   threshold (`liq_threshold_bps`) rather than the borrow LTV, with config
   validation and regression tests. **Deployed code predates this fix.**
2. **Soroban SDK 29.0.1.** The workspace builds and tests against the pinned SDK
   with the required stellar-cli. **Deployed WASM is older.**
3. **Backend on-chain reads.** Positions, health factor, markets and stats are
   read from Soroban contracts (oracle-priced, 1e7-scaled USD as seeded by the
   deploy scripts) and return 502 on simulation failure instead of fabricated
   data. New endpoints: `/v1/stats`, `/v1/liquidatable`, `/v1/history/:user`.
4. **Frontend wiring.** Supply, borrow, withdraw, repay and liquidation submit
   wallet-signed transactions through `@stellarpay/sdk` 0.2.0. Mock statistics,
   testimonials, Solana support and bridge success paths were removed. The
   bridge UI states that it is not deployed.
5. **SDK 0.2.0.** Complete Soroban methods, wallet signer, tests and packaging.
   Not published to npm.
6. **Infrastructure.** Attester keys mounted from a Kubernetes Secret,
   liveness/readiness probes, PodDisruptionBudgets for multi-replica services,
   pinned image tags, Soroban RPC endpoint corrected.
7. **Analytics.** The hardcoded TVL snapshot was removed; `/v1/stats` now
   includes oracle-priced `supplyUsd`/`borrowUsd` per market, and the analytics
   service derives TVL from that endpoint (3 tests).
8. **Dependencies.** Zod was upgraded to 4.6.7 in all backend workspaces and
   safe axios/follow-redirects fixes were applied in the SDK; suites re-ran.
   Remaining major-version advisories are listed above.
9. **Oracle USD units.** The deployed oracle is seeded with 1e7-scaled USD
   prices (live probe: XLM `100000`, USDC `10000000`), so `value_of` returns
   1e7-scaled USD. The backend divided by `1e14`, understating TVL/position USD
   by 10^7; it now divides by `1e7`. Contract comments and test seeds were
   aligned to the same convention; 132 Rust tests still pass.
10. **`assets()` fallback.** The deployed pool predates the `assets()` view. The
    SDK (`stellar.marketAssets`) and API (`STELLAR_MARKET_ASSETS`) fall back to
    the configured list when the view is missing; previously every live market
    read failed with `HostError: Error(WasmVm, MissingValue)`. Live SDK and API
    reads now return on-chain markets.
11. **Stellar SDK upgrade (API + relayer).** Both workspaces pinned
    `@stellar/stellar-sdk` 12, which fails to parse current Soroban transaction
    data (`TypeError: Bad union switch: 1`) against the testnet RPC. They now
    use 16.4.1, matching the indexer/bridge/SDK; live `getProtocolStats()`
    returns `tvlUsd: 70` instead of throwing. The deployed pool's corrupt
    negative `total_borrow` (−39 USDC base units) is clamped to zero in the
    reader.

## Critical remaining blockers

| Blocker                                   | Priority | Action needed                                                                                                                                   |
| ----------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Deployed contracts ≠ source               | High     | Redeploy with the admin key; then re-run parity and E2E checks                                                                                  |
| Contract WASM build gate                  | Medium   | `stellar-cli` 25.2.0 rejects rustc 1.91.0 while soroban-sdk 29.0.1 requires it; use a compatible CLI+rustc pair for spec-shaken production WASM |
| No EVM bridge deployment                  | Medium   | Fund a deployer key, deploy `Bridge.sol`, run attesters                                                                                         |
| No hosted dashboard/API                   | Medium   | Hosting account + DNS control                                                                                                                   |
| No external audit                         | High     | Engage an auditor; nothing here claims otherwise                                                                                                |
| Bridge/attester integration not exercised | Medium   | Requires the bridge deployment above                                                                                                            |
| Next.js 14 critical advisories            | High     | Plan the Next 16 + React 19 upgrade and re-run the UI suite                                                                                     |
| Stellar SDK / ethers high advisories      | Medium   | Major-version upgrade with contract-call regression testing                                                                                     |

## Evidence

- Contract build output and WASM hashes: this pass (see `DEPLOYMENTS.md`)
- Backend/SDK/Frontend test output: command output in this pass
- Historical live run: `verification/testnet-e2e-2026-11-04.md` and `.json`
  (executed against the 2026-11-04 deployment, pre-fix)
