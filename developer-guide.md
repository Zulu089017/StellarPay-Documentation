# Developer Guide

> Day-to-day workflow for the StellarPay polyrepo. For the contribution process
> see
> [`CONTRIBUTING.md`](https://github.com/Zulu089017/StellarPay-Documentation/blob/main/CONTRIBUTING.md).
> For the status of every check, see
> [`verification-status.md`](verification-status.md).

## Prerequisites

| Tool    | Version                  | Notes                                       |
| ------- | ------------------------ | ------------------------------------------- |
| Node.js | ≥ 22.5                   | CI pins 22; this workspace was tested on 24 |
| npm     | bundled with Node        | the only package manager in every repo      |
| Rust    | 1.91.0 + `wasm32v1-none` | soroban-sdk 29.0.1                          |
| Docker  | ≥ 24                     | optional (Postgres / Redis / local stack)   |

`pnpm`, Turborepo and the shared `packages/*` are **not** used by the polyrepo.
Each repository has its own `package-lock.json` and scripts.

**Lockfile policy:** every JavaScript repository commits exactly one
`package-lock.json` at its root and CI installs with `npm ci`. Do not commit a
`pnpm-lock.yaml`, and do not let CI fall back to `npm install` — that would make
builds non-reproducible. Dependency upgrades that change the lockfile are
accepted only with the full typecheck/lint/test/build run in the same change.

## Repository layout

| Repository                  | Key paths                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| `StellarPay-Frontend`       | `app/`, `components/`, `lib/`, `public/`, `tests/`, `vendor/`                                          |
| `StellarPay-Backend`        | `apps/api`, `services/{payment,cron,indexer,notification,analytics}`                                   |
| `StellarPay-Contracts`      | `lending/`, `collateral/`, `oracle/`, `liquidation/`, `integration-tests/`, `scripts/`, `deployments/` |
| `StellarPay-SDK`            | `src/`, `tests/`, `dist/`                                                                              |
| `StellarPay-Documentation`  | this repository                                                                                        |
| `StellarPay-Infrastructure` | `docker/`, `kubernetes/`, `monitoring/`, `terraform/`, `scripts/`                                      |

See [`repositories.md`](repositories.md) for ownership and interfaces.

## Local development

### 1. Start infrastructure

From `StellarPay-Infrastructure`:

```bash
cp .env.example .env
npm run dev:up        # Postgres 16 on :5432, Redis 7 on :6379
```

### 2. Frontend

```bash
cd StellarPay-Frontend
npm ci
cp .env.example .env.local        # NEXT_PUBLIC_API_URL, NEXT_PUBLIC_STELLAR_RPC, contract IDs
npm run dev                        # http://localhost:3000
```

The SDK is consumed from the vendored tarball in `vendor/`. Refresh it after an
SDK change:

```bash
npm run vendor:sdk                 # packs ../StellarPay-SDK into vendor/
npm install
```

### 3. Backend

```bash
cd StellarPay-Backend
npm ci
cp apps/api/.env.example apps/api/.env
cp services/payment/.env.example services/payment/.env
cp services/indexer/.env.example services/indexer/.env
cp services/cron/.env.example services/cron/.env
npm run prisma:generate
npm run dev:api                    # :4000
npm run dev:bridge                 # :4100
npm run dev:indexer                # :4200
npm run dev:relayer
```

Contract IDs come from `StellarPay-SDK/src/manifest.json` (the copy of
`StellarPay-Contracts/deployments/manifest.json`); the `.env.example` files
carry the values from the last deployment. Stellar RPC endpoints are Soroban
RPC, not Horizon — see [`stellar-integration.md`](stellar-integration.md).

### 4. Contracts

```bash
cd StellarPay-Contracts
SOROBAN_SDK_BUILD_SYSTEM_SUPPORTS_SPEC_SHAKING_V2=1 \
  cargo build --workspace --locked --target wasm32v1-none --release   # Soroban WASM (see DEPLOYMENTS.md toolchain note)
npm ci && npx hardhat compile                                        # EVM Bridge.sol
```

### 5. SDK

```bash
cd StellarPay-SDK
npm ci && npm run build
```

## Testing

Each repository is tested independently:

```bash
# Contracts: 130 Rust tests + 22 Hardhat Bridge tests
cd StellarPay-Contracts && cargo test --workspace --locked
cd StellarPay-Contracts && npx hardhat test

# Backend: api 41, indexer 57, bridge 56, notification 6, analytics 6, relayer 1
cd StellarPay-Backend && npm test

# SDK: 18
cd StellarPay-SDK && npm test

# Frontend: 3
cd StellarPay-Frontend && npm test
```

## Type checking, linting and formatting

```bash
# Frontend
npm run typecheck && npm run lint

# Backend
npm run typecheck && npm run lint && npm run format:check

# SDK
npm run typecheck && npm run lint && npm run format:check

# Contracts
cargo fmt --check
cargo clippy --workspace --all-targets --locked -- -D warnings

# Infrastructure
npm run validate && npm run check:compose && npm run format:check
```

CI runs these from each repository's workflow; the monorepo's old Turbo pipeline
is no longer the entry point.

## Building for production

```bash
cd StellarPay-Frontend && npm run build
cd StellarPay-Backend && npm run build
cd StellarPay-SDK && npm run build
cd StellarPay-Contracts && cargo build --workspace --target wasm32v1-none --release
```

The frontend build needs `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STELLAR_RPC` and
the contract IDs (see its `.env.example`).

## Git workflow

[Conventional Commits](https://www.conventionalcommits.org/):

```
feat(scope): description
fix(scope): description
refactor(scope): description
test(scope): description
docs: description
security: description
perf(scope): description
```

Create the change in the repository that owns it. A change that crosses
repositories (e.g. a contract redeploy) is a coordinated release, not a monorepo
commit — see [`repositories.md`](repositories.md) § Update protocol.

## Adding a contract

1. Create `my-contract/soroban/` with a `Cargo.toml` using the workspace
   `soroban-sdk` version (`=29.0.1`).
2. Add the member to `Cargo.toml`.
3. Add unit tests and, if it interacts with other contracts, an integration test
   under `integration-tests/`.
4. Run `cargo fmt`,
   `cargo clippy --workspace --all-targets --locked -- -D warnings` and
   `cargo test --workspace --locked`.
5. Update [`invariants.md`](invariants.md) if the contract introduces or changes
   an invariant.

## API development

- Routes: `StellarPay-Backend/apps/api/src/routes/`
- Middleware: `apps/api/src/middleware/`
- Tests: `apps/api/src/tests/`
- Prisma schema: `apps/api/prisma/schema.prisma`
- Validate input with `zod` at the boundary; return structured errors.

## Deployment

See [`deployment.md`](deployment.md) for the runbook and
[`DEPLOYMENTS.md`](DEPLOYMENTS.md) for current addresses, parity status and
verification evidence.
