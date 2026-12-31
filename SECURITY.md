# Security Policy

> **StellarPay is testnet-stage and unaudited. Do not deposit real assets.**

## Audit plan

Target: **Q1 2027**, subject to SCF Wave 8 funding. **No audit firm has been
engaged and no quote or letter of intent has been received**; this section is a
plan, not an engagement. Scope (line counts measured from the tree on
2026-10-20): the Soroban contracts (~6,200 lines of Rust, including in-file
`#[cfg(test)]` modules), `Bridge.sol` + `WrappedToken.sol` (~415 lines of
Solidity), bridge middleware, relayer, API + indexer + SDK. Pre-audit checklist:
[`audit-checklist.md`](audit-checklist.md).

> No audit engagement has been signed. Nothing in this repository should be read
> as an audit result.

## Reporting a vulnerability

Do **not** file public issues and **do not** open a pull request with exploit
details.

**Preferred channel — GitHub private vulnerability reporting:**

<https://github.com/Zulu089017/StellarPay-Documentation/security/advisories/new>

GitHub private vulnerability reporting is the **only** reporting channel. The
project owns no mail domain, so no security email address is published. Do not
send reports to any address on a domain the project does not control.

Include: description and impact; PoC or steps; affected subproject and version;
name for credit (optional). Acknowledged within **3 business days**; critical
fix within **30 days**; **90-day coordinated disclosure** (extensions only by
mutual agreement).

**Safe harbor:** good-faith research against testnet deployments is authorized —
no legal action. No mainnet exists; don't exfiltrate/destroy data or disrupt
users.

## Bug bounty

No bug bounty programme is active. Payout amounts have not been approved, so no
bounty is offered or implied and no placeholder amounts are published. The
coordinated disclosure policy above applies. A bounty may be announced after an
external audit and funding are in place; do not assume any payment.

## Known risks (from `docs/invariants.md`)

All contract invariants (L, Q, C, O, V, W, B) have executing tests. Cross-system
invariants X-1…X-4 have executable predicate tests in the indexer reconciler,
and the `unwrap` → `Bridge.release` pipeline is implemented with state-machine
tests. Two gaps remain and are audit priorities: the reconciler has **not run
against a populated live cross-chain deployment**, so X-1…X-4 currently pass on
empty or sparse state, and the release pipeline has **not been run against a
deployed EVM `Bridge`** (none exists yet).

The exact status of every check in this repository — including the checks that
could **not** be executed in the last verification pass — is recorded in
[`docs/verification-status.md`](verification-status.md).
