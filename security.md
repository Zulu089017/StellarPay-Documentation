# Security Model

> **Status: testnet-stage — not yet audited.** Intended security model and the
> plan to close remaining gaps before mainnet.

## Threat model

| Adversary           | Capability                    | Mitigation                                         |
| ------------------- | ----------------------------- | -------------------------------------------------- |
| Attester key leak   | Sign malicious wrap/release   | 2-of-3 `BridgeSet` (ed25519, sorted-index)         |
| Source-chain reorg  | Replay a `Locked` event       | Salts + `confirmations` on EVM watcher             |
| Stale oracle        | Borrow at bad prices          | Heartbeat + median of ≥2 publishers                |
| Underwater position | No liquidator                 | Permissionless `liquidate()`                       |
| Rate-limit bypass   | Mint $1B/hour                 | Per-hour mint circuit breaker                      |
| Admin compromise    | Upgrade/drain                 | Multi-admin threshold + 24h timelock; direct pause |
| Cross-chain replay  | Reuse an attestation          | `chain_id` in payload; EIP-712 on EVM              |
| ECDSA malleability  | Second valid sig for a digest | OZ `ECDSA` (s bound to half-order)                 |

> Economic risk design: [`docs/risk.md`](risk.md).

## Open findings from the 2026-11-04 live testnet run

These were found by executing the deployed contracts, not by reading them.
Evidence (transaction hashes, state readings) is in
[`docs/verification/testnet-e2e-2026-11-04.json`](verification/testnet-e2e-2026-11-04.json).

| ID                             | Severity     | Finding                                                                                                                                                                                                                                                                                                               |
| ------------------------------ | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **LIQ-RAW-UNITS**              | **Critical** | `liquidation.liquidate` decides whether a position is underwater by comparing **raw token units** (`vault.position >= pool.debt_of`) instead of oracle-priced USD values. A position with $100.01 collateral and $60 debt was liquidated on testnet (tx `0a8a4cfb…`). Invariant Q-1 as documented is not implemented. |
| **LIQ-NO-ORACLE**              | **Critical** | The same defect in the other direction: a position that is genuinely insolvent after a price drop ($10.00 collateral vs $16 debt) **cannot** be liquidated — `liquidate` reverts because raw collateral units still exceed raw debt units. The protocol accrues uncollectable bad debt.                               |
| **NO-ASSET-CUSTODY**           | **High**     | No Soroban contract moves tokens. `lending_pool.supply/withdraw/borrow/repay`, `collateral_vault.deposit/seize` and `wrapped_asset.mint/burn` only mutate internal storage; there is no `token::Client` / SAC transfer anywhere in the workspace. Balances are an internal ledger, not custody of real assets.        |
| **ADMIN-NOT-MULTISIG**         | **Medium**   | `lending_controller.require_admin` and `require_admin_multisig` both `require_auth()` on the **first** admin only. The stored `threshold` is never enforced, so the documented N-of-M admin model does not exist; any single admin can pause or rotate the bridge set (the latter is at least timelocked).            |
| **MISSING-USER-ENTRYPOINTS**   | **Medium**   | The controller exposes `supply_collateral` and `borrow` but no `repay`, `withdraw`, or `liquidate` entry point. Users must call `lending_pool` / `liquidation` directly, which bypasses the controller's oracle-based LTV checks for those paths.                                                                     |
| **BORROW-REQUIRES-COLLATERAL** | **Low**      | `lending_controller.borrow` requires `collateral_amount > 0` and re-deposits every call, so a borrower cannot draw additional debt against an existing position without posting more collateral.                                                                                                                      |

### Remediation status (verified 2026-12-15)

Source-level fixes landed for the findings below and were re-verified with the
Rust toolchain on 2026-12-15: `cargo test --workspace --locked` runs 130 tests
(0 failures), and `cargo fmt --check` / `clippy -D warnings` are clean. The
**deployed 2026-11-04 WASM predates these fixes** (source/deployment parity is
0/6), so the deployed contracts remain vulnerable until they are redeployed.

| ID                            | Status                                   | What changed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LIQ-RAW-UNITS / LIQ-NO-ORACLE | **Fixed in source, 130 Rust tests pass** | `liquidation.liquidate` values collateral and debt via `oracle.value_of`, gates on `debt_value > coll_value * liq_threshold_bps / 10_000` (vault threshold, not the borrow LTV), and converts the repay value (+ bonus, − fee) back into collateral units via the oracle price. Config validation rejects `bonus`/`fee` > 100% and `close_factor` outside 1…10 000 bps. Regression tests R-1…R-9 cover solvent, insolvent, threshold boundary, vault-vs-pool threshold, missing price, partial liquidation and bonus inclusion. |
| ADMIN-NOT-MULTISIG            | **Fixed in source, 130 Rust tests pass** | `require_admin_multisig(approvals)` now enforces a real threshold: `approvals.len() >= threshold`, membership, no duplicates, and `require_auth()` on every listed approver. `add_admin`, `remove_admin`, `set_threshold`, `propose_bridge`, `execute_bridge` and `set_bridge` all take `approvals`. Raising the mint cap requires quorum; tightening it stays single-admin so an emergency brake cannot be blocked. `set_paused` remains single-admin by design.                                                               |
| MISSING-USER-ENTRYPOINTS      | **Fixed in source, 130 Rust tests pass** | Controller gained `repay(user, asset, amount)` (returns the amount actually applied) and `withdraw_collateral(user, asset, amount)`, which aggregates debt across every asset from the new `lending_pool.assets()` view and rejects withdrawals that breach LTV.                                                                                                                                                                                                                                                                |
| NO-ASSET-CUSTODY              | **Fixed in source, 130 Rust tests pass** | `lending_pool` transfers SAC tokens on supply/withdraw/borrow/repay via `token::Client`, and `collateral_vault` transfers on deposit/withdraw/seize; the liquidation contract seizes through the vault. Test fixtures register Stellar Asset Contracts and assert real balance deltas. Not deployed.                                                                                                                                                                                                                            |
| BORROW-REQUIRES-COLLATERAL    | **Open**                                 | `borrow` still requires `collateral_amount > 0`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

### What the live run did **not** cover

- Stale-price rejection: `get_price` uses
  `effective_ttl = max(heartbeat, 300 ledgers)`, so ~25 minutes of ledgers are
  needed. Covered by the Rust `oracle` invariant suite only.
- `wrap` with a valid 2-of-3 attestation: the off-chain signer was not run
  against the new keys in this pass. The rejection path (no attestations → no
  mint) was verified live.
- Asset-custody behaviour on the deployed contracts: the deployed WASM predates
  the SAC-transfer implementation, so live custody cannot be exercised until the
  contracts are redeployed.

## Status of known gaps

Contract TODOs are **not** all closed, and the deployed contracts still contain
the 2026-11-04 defects (Q-1 in particular). The current source fixes them and
the Rust suite covers the rest — see [`docs/invariants.md`](invariants.md)
(L-1…L-16, Q-1…Q-9, C-1…C-8, O-1…O-5, V-1…V-5, W-3…W-6, B-1…B-7).

**Remaining:**

- [x] X-1…X-4 cross-system predicates tested
      (`services/payment/src/invariants.ts`) and the unwrap → `Bridge.release`
      pipeline wired with state-machine tests
- [x] Live reconciliation job feeding X-1…X-4 from chain + database —
      implemented and scheduled in `services/indexer/src/reconcile/` with
      persisted runs; it has not yet run against a deployment with real activity
      or a deployed EVM `Bridge`
- [ ] Release pipeline exercised against a deployed EVM `Bridge` (none exists
      yet)
- [x] Fix LIQ-RAW-UNITS / LIQ-NO-ORACLE (oracle-priced liquidation) and add
      regression tests (source; not deployed)
- [x] Custody SAC tokens (pool/vault transfers); not deployed
- [x] Enforce the admin threshold (source; not deployed)
- [x] Live on-testnet lifecycle run (2026-11-04, funded via Friendbot)
- [ ] Load test (1,000 users); chaos tests
- [x] `cargo audit` / `npm audit` gates — Contracts CI runs `cargo-audit` 0.23.0
      in a dedicated `audit` job (exit 0 on 2026-12-15; 15 allowed warnings; two
      host-only advisories justified in `.cargo/audit.toml`);
      `npm audit --audit-level=high` is blocking in the active repositories with
      0 high/critical findings (moderate dev-tooling advisories are documented
      in `verification-status.md`)

## Audit

Target **Q1 2027**, subject to SCF Wave 8 funding. **No audit firm has been
engaged and no quote has been received.** Scope and full plan:
[`SECURITY.md`](SECURITY.md).

## Grant Fund Allocation

The SCF Wave 8 ask is not finalized. The intended split is majority audit, with
pre-audit review and operations/infra as smaller lines; no dollar amounts are
committed here.

## Bug bounty & disclosure

Bounty scope, tiers, payouts (post-audit, within 60 days; amounts are
placeholders) and the disclosure policy (90-day coordinated window, safe
harbor): [`SECURITY.md`](SECURITY.md).
