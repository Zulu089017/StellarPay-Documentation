# Feature Evidence Inventory

> **Purpose.** For every feature advertised in the README, record where it is
> implemented, which tests exercise it, what it needs to be configured or
> deployed, where it is documented, and — most importantly — **what has actually
> been verified and by which command**.
>
> **Last verified:** 2026-12-15, in the container described in
> [`docs/verification-status.md`](verification-status.md). Test counts in this
> table reflect the polyrepo source as of that date.
>
> **Live testnet evidence (2026-11-04):** supply → borrow → interest → repay →
> withdraw, pause enforcement, and both liquidation directions were executed
> against the deployed contracts. Transaction hashes and state readings:
> [`docs/verification/testnet-e2e-2026-11-04.md`](verification/testnet-e2e-2026-11-04.md).
> That run also **disproved** the documented Q-1 invariant and exposed the
> absence of on-chain asset custody — read [`docs/security.md`](security.md)
> before relying on any row below that says "verified".

## Legend

| Status                      | Meaning                                                                                                                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅ **Verified**             | The command that exercises the feature was executed here and passed.                                                                                                                |
| ⚠️ **Source-verified only** | The code and its tests exist and were inspected, but the toolchain needed to execute them is not available in this environment (no Rust toolchain, no `slither`, no Docker daemon). |
| 🟡 **Partial**              | Part of the feature is verified; a named part is not.                                                                                                                               |
| ⛔ **Not implemented**      | Documented gap — no implementation and no test.                                                                                                                                     |
| 📋 **Planned**              | Intended work; nothing to run yet.                                                                                                                                                  |

---

## 1. Soroban lending protocol

### 1.1 Supply / withdraw (share-priced deposits)

| Aspect          | Detail                                                                                                                                                                                                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation  | `contracts/lending/soroban/src/lib.rs` (`supply`, `withdraw`, `deposit_shares_of`, `total_deposit_shares`)                                                                                                                                                                                                        |
| Tests           | 18 `invariant_*` tests in the same file (L-1…L-10 family) + `prop_lending_pool_random_ops` in `contracts/integration-tests/src/property.rs`                                                                                                                                                                       |
| Config / deploy | Asset must be registered with `add_asset` (base rate, slopes, kink, reserve factor, LTV) and a `collateral_vault` + `oracle` address                                                                                                                                                                              |
| Docs            | [`docs/contracts.md`](contracts.md), [`docs/invariants.md`](invariants.md) §4                                                                                                                                                                                                                                     |
| Verification    | 🟡 **Executed locally with real token custody.** `cargo test --workspace --locked` → **130 passed, 0 failed** (2026-12-15); `supply`/`withdraw` pull/push SAC tokens and tests assert balance deltas. The deployed 2026-11-04 WASM predates custody (parity 0/6), so Testnet still runs the accounting-only code. |

### 1.2 Borrow / repay (index-based debt)

| Aspect          | Detail                                                                                                                                                                                                                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation  | `contracts/lending/soroban/src/lib.rs` (`borrow`, `repay`, `borrow_raw`, `repay_on_behalf`, `debt_of`, `borrow_index`)                                                                                                                                                                                               |
| Tests           | `invariant_*` tests (L-2, L-3, L-6, L-8, L-10), `prop_repay_bounded`, `prop_health_factor_monotonic`                                                                                                                                                                                                                 |
| Config / deploy | Oracle price for the collateral asset; LTV ≤ 10 000 bps                                                                                                                                                                                                                                                              |
| Docs            | [`docs/invariants.md`](invariants.md) §4, [`docs/rate-model.md`](rate-model.md)                                                                                                                                                                                                                                      |
| Verification    | 🟡 Executed live on testnet (2026-11-04 deployment): `borrow` → `debt_of = 500_000_000`, over-borrow beyond LTV reverted with debt unchanged, `repay` cleared the debt to 0, interest accrued. That deployed version is accounting-only; source now transfers SAC tokens and is covered by the 130-test local suite. |

### 1.3 Collateral vault

| Aspect          | Detail                                                                                                                        |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Implementation  | `contracts/collateral/soroban/src/lib.rs` (`deposit`, `withdraw`, `seize`, `position`, `total_by_asset`, `set_liq_threshold`) |
| Tests           | 4 `invariant_*` tests (V-1…V-5 family) + `prop_collateral_vault_invariants`                                                   |
| Config / deploy | Operator allow-list (`add_operator`) — the lending pool must be an operator                                                   |
| Docs            | [`docs/invariants.md`](invariants.md) §3                                                                                      |
| Verification    | ⚠️ Source-verified only                                                                                                       |

### 1.4 Health factor and LTV enforcement

| Aspect          | Detail                                                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Implementation  | `contracts/lending/soroban/src/lib.rs` (`health_factor`, borrow-time LTV check), `contracts/lending/controller/src/lib.rs` (`borrow` cross-call) |
| Tests           | `prop_health_factor_monotonic` (asserts HF never increases after a borrow), `invariant_C8` (controller cross-call)                               |
| Config / deploy | Oracle price freshness window                                                                                                                    |
| Docs            | [`docs/invariants.md`](invariants.md) L-10, C-8                                                                                                  |
| Verification    | ⚠️ Source-verified only                                                                                                                          |

### 1.5 Interest accrual

| Aspect          | Detail                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Implementation  | `contracts/lending/soroban/src/lib.rs` (`accrue_interest`, `borrow_apy_bps`) — utilisation curve with kink, index-based |
| Tests           | `invariant_*` tests for index monotonicity (L-2) and "accrue does not change `total_borrow`" (L-8)                      |
| Config / deploy | `base_rate_bps`, `slope1_bps`, `slope2_bps`, `kink_bps`, `reserve_factor_bps` per asset                                 |
| Docs            | [`docs/rate-model.md`](rate-model.md)                                                                                   |
| Verification    | ⚠️ Source-verified only                                                                                                 |

### 1.6 Liquidation engine

| Aspect          | Detail                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation  | `contracts/liquidation/soroban/src/lib.rs` (`liquidate`, close factor, bonus, fee)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Tests           | 6 `invariant_*` tests (Q-3…Q-9) + `contracts/integration-tests/src/cross_contract.rs` for the atomic repay→seize path (Q-5, Q-6)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Config / deploy | `close_factor_bps`, `liquidation_bonus_bps`, `fee_bps`; the liquidation contract must be authorised by the lending pool                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Docs            | [`docs/invariants.md`](invariants.md) §5, [`docs/risk.md`](risk.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Verification    | 🟡 **Fixed in source, not yet deployed.** The live run of 2026-11-04 disproved the design: a solvent position ($100.01 collateral / $60 debt) was liquidated and an insolvent one ($10.00 / $16) could not be, because `liquidate` compared raw units instead of oracle values. The source now prices collateral and debt through the oracle and has regression tests (`regression_solvent_position_never_liquidated`, `regression_insolvent_position_liquidatable`, `regression_oracle_priced_seize_includes_bonus`, `regression_missing_oracle_price_reverts`), all passing in the 130-test suite. The deployed Wasm predates the fix (parity 0/6), so Testnet behaviour changes only after a redeploy. |

### 1.7 Oracle

| Aspect          | Detail                                                                                                                                                                                                                                                                                                                                               |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation  | `contracts/oracle/soroban/src/lib.rs` (`set_price`, `get_price`, `value_of`, publisher allow-list, heartbeat)                                                                                                                                                                                                                                        |
| Tests           | 4 `invariant_*` tests (O-1, O-2, O-3, O-5)                                                                                                                                                                                                                                                                                                           |
| Config / deploy | `add_publisher`, per-asset heartbeat, price scaling (10⁻⁷)                                                                                                                                                                                                                                                                                           |
| Docs            | [`docs/invariants.md`](invariants.md) §2, [`docs/risk.md`](risk.md)                                                                                                                                                                                                                                                                                  |
| Verification    | ⚠️ Source-verified only. **Oracle wording:** this is a StellarPay `Reflector`-style on-chain price feed adapter with publisher allow-list, median-of-≥2 aggregation and heartbeat staleness checks. It is **not** a Chainlink feed integration, and it is **not** a Stellar Reflect feed integration. Chainlink is on the roadmap as a planned item. |

### 1.8 Bridge attestation pipeline (Soroban side)

| Aspect          | Detail                                                                                                                                                                                                                                                                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation  | `contracts/lending/controller/src/lib.rs` (`wrap`, `unwrap`, ed25519 attestation verification, salt replay protection, per-hour mint cap, pause surface)                                                                                                                                                                                       |
| Tests           | 6 `invariant_*` tests (C-2…C-6) incl. the cross-language canonical-digest canary `invariant_C6_payload_digest_matches_ts`                                                                                                                                                                                                                      |
| Config / deploy | `set_bridge` (ed25519 public key), admin-only `set_paused`                                                                                                                                                                                                                                                                                     |
| Docs            | [`docs/invariants.md`](invariants.md) §6, [`docs/contracts.md`](contracts.md)                                                                                                                                                                                                                                                                  |
| Verification    | ✅ **Cross-language digest verified** — the matching digest `fd426f52…` is asserted on both sides: `contracts/lending/controller/src/lib.rs` (Rust) and `services/payment/tests/signer.test.ts` (TypeScript). The TypeScript side **was executed here** (`npm test -w @stellarpay/bridge` → 17 passed). The Rust side is source-verified only. |

### 1.9 Governance and rewards

| Aspect          | Detail                                                                                                                                                                       |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation  | `contracts/governance/soroban/src/lib.rs`, `contracts/rewards/soroban/src/lib.rs`                                                                                            |
| Tests           | `contracts/integration-tests/src/governance.rs` (9 tests), `contracts/integration-tests/src/rewards.rs` (6 tests)                                                            |
| Config / deploy | Governance admin / multisig configuration                                                                                                                                    |
| Docs            | [`docs/governance.md`](governance.md)                                                                                                                                        |
| Verification    | ⚠️ Source-verified only. Note: `governance` and `rewards` are **not** part of the 7 contracts listed in `DEPLOYMENTS.md` — see the deployment table for which ones are live. |

## 2. EVM bridge

| Aspect          | Detail                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation  | `lending/evm/Bridge.sol` in StellarPay-Contracts (upgradeable, EIP-712 `release`, quorum-gated attester set, pause, salt replay protection) |
| Tests           | `lending/evm/test/Bridge.test.ts` — **17 tests passing**, executed here with `npx hardhat compile && npx hardhat test`                      |
| Config / deploy | `DEPLOYER_PK`, `SEPOLIA_RPC`, `MUMBAI_RPC` env vars; `contracts/package-lock.json` for `npm ci`                                             |
| Docs            | [`docs/invariants.md`](invariants.md) §7, [`docs/contracts.md`](contracts.md)                                                               |
| Verification    | ✅ Compile + tests verified locally. ⛔ **Not deployed** to Sepolia/Amoy — the addresses in `DEPLOYMENTS.md` are `0x000…0` placeholders.    |

## 3. Off-chain services

| Feature                                                          | Implementation                                                                                                     | Tests                                                                                     | Verification                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bridge middleware (attestation, event watching, release signing) | `services/payment/src/` (`attest/signer.ts`, `stellarPayment.ts`, `receipt.ts`, `chains/{ethereum.ts,polygon.ts}`) | `services/payment/tests/{signer,validation,index,invariants,release,unwrapEvent}.test.ts` | ✅ 56 tests passed (`npm test -w @stellarpay/bridge`), `tsc --noEmit` clean; includes the X-1…X-4 predicates + 2,000-operation property test (`invariants.test.ts`). The unwrap → release path is wired (Issue #71 closed) but disabled without EVM config and never exercised against a deployed Bridge. Solana is **not** a working bridge — `services/payment/src/chains/solana.ts` is a scaffold/planned. |
| Transaction relayer                                              | `services/cron/src/`                                                                                               | `services/cron/tests/index.test.ts`                                                       | ✅ 1 test passed, `tsc --noEmit` clean                                                                                                                                                                                                                                                                                                                                                                        |
| Event indexer (Postgres)                                         | `services/indexer/src/events/` (Soroban `getEvents` + EVM logs)                                                    | `services/indexer/tests/{decode,stream,evm,index}.test.ts`                                | ✅ **57 tests passed**, `tsc --noEmit` clean, `prisma generate` OK; live RPC smoke fetched the real retention window                                                                                                                                                                                                                                                                                          |
| Public REST + WebSocket API                                      | `apps/api/src/routes/`, `apps/api/src/index.ts`                                                                    | `apps/api/src/tests/*.test.ts`                                                            | ✅ 41 tests passed, `tsc --noEmit` clean; markets (including `borrowIndex` via `lending_pool.borrow_index`), positions and health factor read live Soroban state via `apps/api/src/stellar/reader.ts` and return 502 on RPC failure instead of DB-derived numbers; `consistency.test.ts` checks all six X-4 values against mocked Soroban RPC and fails on a 1-base-unit divergence                           |
| Notification service                                             | `services/notification/src/websocket.ts`                                                                           | `services/notification/tests/websocket.test.ts`                                           | ✅ 6 tests passed (`npm test -w @stellarpay/notification`): connect/broadcast, multi-client fan-out, unsubscribe, named channels, disconnect safety, malformed frames; `tsc --noEmit` clean                                                                                                                                                                                                                   |
| Analytics service                                                | `services/analytics/src/tvl.ts`                                                                                    | `services/analytics/tests/tvl.test.ts`                                                    | ✅ 6 tests passed (`npm test -w @stellarpay/analytics`): snapshot mapping, missing `supplyUsd` rejection, API failure, empty markets, exact base-unit conversion (1 satoshi), TVL change/null; TVL is derived from `/v1/stats` (oracle-priced per-market `supplyUsd`), not hardcoded                                                                                                                          |

## 4. Frontend

| Feature                                                               | Implementation        | Tests                                                                        | Verification                                                                                                                                                                                    |
| --------------------------------------------------------------------- | --------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js dashboard (markets, positions, health factor, wrap/unwrap UI) | `app/`, `components/` | `tests/{button,logic,markets-table,api,bridge-widget,wallet-connect}.test.*` | ✅ 36 tests passed; `tsc --noEmit` clean; `next lint` clean; `next build` succeeds (8 routes); bridge form tests cover 7-decimal amount validation, wrap/unwrap mode and source-chain selection |
| Wallet connection (Freighter)                                         | `components/wallet/`  | none                                                                         | ✅ Single Freighter connect flow; the previous EVM connect button was removed. No EVM wallet integration is advertised. Loading/error/connected states are not unit-tested yet (Issue #81).     |

## 5. SDK

| Aspect         | Detail                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation | `src/{client,stellar-env,types,index}.ts` + `src/manifest.json` (SDK 0.3.0, Soroban RPC)                                                                                                                                                                      |
| Tests          | `tests/client.test.ts`                                                                                                                                                                                                                                        |
| Verification   | ✅ 29 tests passed, `tsc --noEmit` clean, `npm run build` produces `dist/`, `npm pack` produces a tarball; includes `wrap()` lock token/amount/destination/fresh-salt assertions and `unwrap()` 32-byte `scvBytes` payloads for EVM hex and Stellar addresses |
| Docs           | [`docs/sdk.md`](sdk.md), [`README`](https://github.com/Zulu089017/StellarPay-SDK/blob/main/README.md)                                                                                                                                                         |
| Release status | ⛔ **Not published to npm.** 0.3.0 is release-ready; publishing requires an npm account/token and explicit authorization. The frontend consumes a vendored tarball until then.                                                                                |

## 6. Cross-system / operational features

| Feature                                       | Status                                      | Notes                                                                                                                                                                                                                                                                         |
| --------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| X-1 wrapped-asset backing                     | ✅ Reconciler + test                        | `services/indexer/src/reconcile/rules.ts` (`checkX1`), run on a schedule; reads `wrapped_asset.total_supply()` by simulation. Live run on the deployed testnet contracts returns 0/0/0 (no activity yet)                                                                      |
| X-2/X-3 wrap/unwrap causality                 | ✅ Reconciler + test                        | `checkX2`/`checkX3` over indexed events + EVM `Locked`/`Burned`/`Released` rows; persisted per run                                                                                                                                                                            |
| X-4 API ↔ on-chain view consistency           | ✅ Reconciler + test                        | `checkX4` compares API (when `API_URL` is set) or DB totals with `lending_pool.total_deposit`/`total_borrow` via simulation                                                                                                                                                   |
| Reconciliation audit trail                    | ✅ Implemented                              | `ReconciliationRun` + `ReconciliationMismatch` tables, `GET /reconcile/runs`, `POST /reconcile/run`, metrics, optional webhook alert                                                                                                                                          |
| Unwrap → `Bridge.release` pipeline            | ✅ Implemented and wired (Issue #71 closed) | Soroban `unwrap` watcher + EIP-712 release submitter + `EvmReleaser` are unit-tested. The leg is disabled unless EVM release config is set, and there is no live EVM deployment to exercise it end to end.                                                                    |
| Hosted dashboard (`app.spg.xyz`)              | ⛔ Not available                            | No DNS record for `app.spg.xyz`; `spg.xyz` resolves to an unrelated third-party site                                                                                                                                                                                          |
| Hosted API (`api.spg.xyz`)                    | ⛔ Not available                            | No DNS record                                                                                                                                                                                                                                                                 |
| EVM bridge deployment (Sepolia / Amoy)        | ⛔ Not deployed                             | Placeholder addresses only. **Only Ethereum and Polygon have a working bridge implementation** today; Solana support is planned (`services/payment/src/chains/solana.ts`).                                                                                                    |
| Smart-contract audit                          | 📋 Planned                                  | Target Q1 2027, quotes not yet received — see [`SECURITY.md`](SECURITY.md)                                                                                                                                                                                                    |
| Bug bounty                                    | 📋 Planned                                  | Post-audit, within 60 days of the report                                                                                                                                                                                                                                      |
| `cargo audit` / Rust dependency advisory gate | ✅ Implemented and executed                 | Contracts CI runs a dedicated `audit` job pinned to `cargo-audit 0.23.0` (`cargo install cargo-audit --version 0.23.0 --locked && cargo audit`); local run on 2026-12-15 exits 0 (15 allowed warnings; 2 host-only advisories ignored with rationale in `.cargo/audit.toml`). |
| Load / chaos testing                          | 📋 Planned                                  | Listed in `docs/security.md`                                                                                                                                                                                                                                                  |
| Live on-testnet DR dry-run                    | 📋 Planned                                  | Requires funded admin keys                                                                                                                                                                                                                                                    |

## 7. How to re-verify this inventory

Each repository is verified independently from its own checkout:

```bash
# StellarPay-Contracts (requires Rust 1.91.0 + wasm32v1-none)
cargo test --workspace --locked
cargo clippy --workspace --all-targets -- -D warnings
npx hardhat compile && npx hardhat test
node scripts/verify-deployments.mjs        # read-only check of the manifest

# StellarPay-Backend (npm workspaces)
npm ci
npm run typecheck && npm run lint && npm test
npm test -w @stellarpay/bridge
npm test -w @stellarpay/relayer
npm test -w @stellarpay/indexer
npm test -w @stellarpay/api

# StellarPay-SDK
npm ci && npm run typecheck && npm test && npm run build

# StellarPay-Frontend
npm ci && npm run typecheck && npm run lint && npm test && npm run build

# StellarPay-Infrastructure
npm run validate && npm run check:compose && npm run format:check
```
