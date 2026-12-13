# StellarPay Roadmap

> **SCF Wave 8 Grant Scope** (MVP — what this grant funds): Bridge + Lending
> Pool + Collateral Vault + Oracle + Liquidation Engine (single source chain:
> Ethereum → Stellar). Multi-attester signing, formal audit, testnet-to-mainnet
> path.

---

## 🎯 SCF Wave 8 Grant Scope (MVP — Q3 2026 – Q1 2027)

This is the tightly scoped deliverable for the initial grant:

- [x] Soroban lending pool, collateral vault, oracle, liquidation engine
- [x] EVM `Bridge.sol` source + Hardhat tests — **not deployed** to any EVM
      chain
- [x] Cross-chain bridge middleware with Ed25519 attestation — lock-and-mint and
      unwrap → `Bridge.release` are implemented and tested (Issue #71 closed
      2026-11-06), but the release path is disabled without EVM config and has
      never run against a deployed EVM Bridge
- [x] Off-chain indexer (Soroban RPC `getEvents` + EVM logs → Postgres)
- [x] Public REST + WebSocket API
- [x] TypeScript SDK (0.3.0, not published to npm)
- [x] Next.js dashboard
- [x] Freighter wallet integration (Testnet)
- [x] **Multi-attester signing** — 2-of-3 on-chain `BridgeSet` + off-chain
      threshold collection implemented and unit-tested; no live EVM deployment.
      Staggered hardware key release (HSM/cold/hot) is a post-grant milestone
- [ ] **Formal security audit** — no firm engaged, no quote received; target Q1
      2027 subject to funding
- [ ] E2E testnet flow (Sepolia → Stellar Testnet) — the manual runbook exists
      in [`e2e-testnet-flow.md`](e2e-testnet-flow.md), but the EVM `Bridge` is
      **not deployed**, so the wrap leg has never been executed end to end. See
      [`DEPLOYMENTS.md`](DEPLOYMENTS.md).
- [x] Testnet deployed — 7 Soroban contracts created on Stellar Testnet
      (2026-11-04); source/deployment parity is currently broken (0/6), see
      [`DEPLOYMENTS.md`](DEPLOYMENTS.md)
- [ ] Public demo URL — **no hosted deployment exists** (`app.spg.xyz` has no
      DNS record); run the stack locally
- [x] Attester keys out of plaintext env vars — `ATTESTER_KEYS_FILE` is the
      preferred path and the Kubernetes manifest mounts it from the
      `bridge-attester-keys` Secret at `/var/run/stellarpay/attester-keys`. Full
      HSM/KMS signing remains a post-grant milestone
- [ ] Bug bounty program (post-audit)

**Grant ask:** amount and allocation not finalized; an independent audit is the
largest line item. See
[`security.md` § Grant Fund Allocation](security.md#grant-fund-allocation).

---

## Q4 2026 — Production Readiness (post-grant)

- [ ] Mainnet deployment (Stellar, Ethereum)
- [ ] Chainlink oracle integration
- [x] Rate limiting on API — in-memory + Redis-backed (shared across replicas),
      per-route quote limit, WebSocket caps, rate-limit headers; see
      `docs/monitoring.md` (2026-08)
- [x] Prometheus + Grafana monitoring dashboards — `/metrics` on every TS
      service, scrape + alerting configs, provisioned dashboard,
      docker-compose + k8s manifests; see `docs/monitoring.md` (2026-08)
- [ ] Disaster recovery runbook tested — the doc exists
      ([`disaster-recovery.md`](disaster-recovery.md)); no live dry-run has been
      performed

## Q1 2027 — Ecosystem Growth (future grant)

- [ ] Polygon bridge deployment (EVM watcher already supports Polygon)
- [ ] Solana bridge integration
- [ ] Mobile wallet support (Freighter mobile, Lobstr)
- [ ] Governance token launch + airdrop
- [ ] Liquidity mining / yield farming program
- [ ] Institutional-grade API tier
- [ ] Cross-chain flash loans
- [ ] SDK v2 with improved DX
- [ ] Integration partners (wallets, aggregators)

## Q2 2027 — Advanced Features (future grant)

- [ ] Isolated margin pools
- [ ] Fixed-rate lending terms
- [ ] Credit delegation (undercollateralized loans for whitelisted borrowers)
- [ ] Cross-chain liquid staking derivatives
- [ ] DAO-governed risk parameters
- [ ] MEV-resistant liquidation auctions

## Community & Governance

- [ ] Discord server
- [ ] Monthly community calls
- [ ] Governance forum (Discourse)
- [ ] Grant program for ecosystem builders
- [ ] University research partnerships
