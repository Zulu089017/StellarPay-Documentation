# Polyrepo split

StellarPay is six independent repositories under the
[Zulu089017](https://github.com/Zulu089017) account. The original monorepo,
[DeFi-Lending-StellarPay](https://github.com/Zulu089017/DeFi-Lending-StellarPay),
is kept as a migration reference and is not deleted or archived.

| Repository                  | Contents                                                                  |
| --------------------------- | ------------------------------------------------------------------------- |
| `StellarPay-Frontend`       | Next.js app (`app/`, `components/`, `lib/`, `public/`, `tests/`)          |
| `StellarPay-Backend`        | `apps/api` + `services/{payment,cron,indexer,notification,analytics}`     |
| `StellarPay-Contracts`      | Soroban workspace, `Bridge.sol`, scripts, `deployments/`, `verification/` |
| `StellarPay-SDK`            | `@stellarpay/sdk` source, tests, manifest                                 |
| `StellarPay-Documentation`  | This repository: all docs, deployment records, guides                     |
| `StellarPay-Infrastructure` | Docker Compose, Kubernetes, monitoring, Terraform placeholder, CI         |

## What replaced the workspace tooling

| Monorepo mechanism                          | Polyrepo replacement                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------ |
| `turbo run build/test/lint`                 | Each repo has its own `package.json` scripts; CI runs them               |
| `pnpm-workspace.yaml`                       | npm per repository (`StellarPay-Backend` uses npm workspaces internally) |
| `package-lock.json` (one lockfile)          | One lockfile per repository (`package-lock.json`)                        |
| `workspace:*` on `@stellarpay/sdk`          | `@stellarpay/sdk` from a vendored tarball, then npm                      |
| Shared `packages/tsconfig`                  | Each repo carries its own `tsconfig.json`                                |
| Shared `packages/eslint-config`             | Each repo carries its own `.eslintrc.json`                               |
| Root `.eslintrc.json` extended via `../../` | Self-contained per repo                                                  |

## Versioning

- `@stellarpay/sdk` follows SemVer; the frontend pins a version.
- The API is additive; a breaking change adds `/v2`.
- Contract deployments are recorded in [`DEPLOYMENTS.md`](DEPLOYMENTS.md) and
  identified by contract ID, not by version number.

## History

The Contracts, SDK, Frontend and Documentation repositories were split from the
monorepo with `git filter-branch --subdirectory-filter`, so their commit history
is preserved from the original commits. The Backend repository is a fresh
history because it combines five directories; its migration commit references
the monorepo commit it was split from.
