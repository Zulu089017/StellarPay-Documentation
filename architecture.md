# StellarPay Architecture

## System Overview

StellarPay is a lending protocol built on Stellar's Soroban smart contract
platform. The system consists of **on-chain contracts** (Soroban + an EVM
`Bridge.sol`), **off-chain services** (bridge, relayer, indexer, API), an
**SDK**, and a **Next.js dashboard**.

> **Deployment status:** the Soroban contracts are on Stellar Testnet. The EVM
> bridge and attester set are **not deployed**, so the cross-chain flows below
> are design only until that deployment happens. The deployed Soroban WASM also
> predates the current source; see [`DEPLOYMENTS.md`](DEPLOYMENTS.md).

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER INTERFACES                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │ Web App  │  │  SDK     │  │  API     │  │  CLI / Scripts │  │
│  │ (Next.js)│  │ (TS)     │  │ (Fastify)│  │               │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └───────┬───────┘  │
└───────┼─────────────┼─────────────┼─────────────────┼──────────┘
        │             │             │                 │
┌───────┴─────────────┴─────────────┴─────────────────┴──────────┐
│                      OFF-CHAIN SERVICES                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │ Bridge   │  │ Relayer  │  │ Indexer  │  │ Notifications │  │
│  │ (payment)│  │ (cron)   │  │          │  │               │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └───────┬───────┘  │
└───────┼─────────────┼─────────────┼─────────────────┼──────────┘
        │             │             │                 │
┌───────┴─────────────┴─────────────┴─────────────────┴──────────┐
│                       DATA LAYER                                │
│  ┌──────────────────┐  ┌──────────┐  ┌──────────────────────┐  │
│  │    Postgres      │  │  Redis   │  │ Soroban / EVM RPC    │  │
│  └──────────────────┘  └──────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
        │
┌───────┴─────────────────────────────────────────────────────────┐
│                    ON-CHAIN CONTRACTS                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │ Lending  │ │Collateral│ │ Oracle   │ │ Liquidation      │   │
│  │ Pool     │ │ Vault    │ │          │ │ Engine           │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │Governance│ │ Rewards  │ │ Treasury │ │EVM Bridge (EVM)  │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

Note: the Solana watcher scaffold (`services/payment/src/chains/solana.ts`) is
not a working bridge; Solana is planned.

## Cross-Chain Flow

### Wrap (EVM → Stellar)

```
1. User locks tokens on EVM chain (Bridge.sol)
2. Bridge.sol emits Locked(token, amount, stellarDest, salt)
3. Bridge middleware watches Locked events
4. Attesters sign the canonical payload (sha256 → ed25519)
5. Relayer submits mint tx to Soroban lending_controller
6. Controller verifies attestations → mints wrapped asset
7. Indexer reads the Soroban event stream → API pushes via WebSocket
```

### Unwrap (Stellar → EVM)

The unwrap → release path is implemented and wired (`lending_controller.unwrap`,
the `services/payment` unwrap watcher, EIP-712 release signing and
`EvmReleaser`), and unit-tested (Issue #71 closed 2026-11-06). It is **disabled
unless** `ETHEREUM_/POLYGON_RELEASE_TOKEN`, the relayer key and
`EVM_ATTESTER_KEYS` are configured, and it has **never been exercised against a
live EVM Bridge** because no Bridge is deployed.

```
1. User calls lending_controller.unwrap()
2. Controller burns wrapped asset, emits Unwrapped event
3. Bridge middleware watches Unwrapped events
4. Attesters sign EIP-712 Release typed data
5. EvmReleaser submits Bridge.release() on the source chain
6. EVM chain releases original tokens to user
```

With the release path disabled (the default today), a Stellar unwrap burns the
wrapped asset but does **not** release on EVM. Solana is **not** a source chain
today — the Solana watcher is a scaffold, not a working bridge; wrapping is from
Ethereum and Polygon only.

## Contract Architecture

### Lending Pool (contracts/lending/soroban)

- **supply(asset, amount)** → mints lToken shares
- **withdraw(asset, shares)** → burns shares, returns assets
- **borrow(asset, amount)** → draws against collateral (HF ≥ 1.0 enforced)
- **repay(asset, amount)** → reduces debt (capped at outstanding)
- **supply_collateral(asset, amount)** → locks collateral in vault
- **withdraw_collateral(asset, amount)** → releases collateral

Interest rate model: kinked linear curve

```
if utilization ≤ kink (80%):
  rate = base + slope1 × utilization / kink
else:
  rate = base + slope1 + slope2 × (utilization - kink) / (100% - kink)
```

### Liquidation Engine (contracts/liquidation/soroban)

```
liquidator repays borrower's debt → receives collateral + bonus - fee
bonus = 5% (configurable)
fee = 20% of bonus (configurable)
close_factor = 50% max per tx
```

## Service Architecture

### Bridge Middleware (services/payment)

Event-driven poller:

1. Watches EVM Locked/Burned events (not Solana — the Solana watcher is a
   scaffold, not a working bridge; Solana is planned).
2. Collects Ed25519 attestation signatures
3. Submits mint transactions to Soroban for wraps; for unwraps it enqueues an
   EIP-712 release and `EvmReleaser` submits `Bridge.release`. The release leg
   is wired (Issue #71 closed) but gated by EVM config and has never run against
   a deployed EVM Bridge.
4. Exposes `/health` endpoint for K8s probes

### Indexer (services/indexer)

Reads Soroban contract events + EVM logs → Postgres:

1. Polls Soroban RPC `getEvents` for configured contract IDs (cursor persisted)
2. Decodes and normalizes lending, wrap and unwrap events
3. Upserts into normalized Postgres tables
4. Exposes metrics (`/metrics`, `/health`); the API reads the same database

### Relayer (services/cron)

Transaction relayer with retry + gas bumping:

1. Picks up signed transactions from queue
2. Submits to target chain (Stellar/EVM; Solana relaying is planned and not a
   working bridge today)
3. Retries with exponential backoff
4. Bumps gas on EVM transactions when needed

## Security Model

- **Multi-sig attestation**: n-of-m attesters required for bridge operations
- **Health factor enforcement**: borrow only when HF ≥ 1.0
- **Emergency pause**: admin can pause all state-changing operations
- **Timelock**: governance proposals have mandatory delay before execution
- **Close factor**: max 50% liquidation per tx prevents flash-loan attacks
