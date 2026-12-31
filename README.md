# StellarPay Documentation

Architecture, API, contract, security and operations documentation for the
StellarPay cross-chain lending protocol.

- Repository: `StellarPay-Documentation`
- License: Apache-2.0
- Migration reference: the original monorepo,
  [DeFi-Lending-StellarPay](https://github.com/Zulu089017/DeFi-Lending-StellarPay)

> **Status: testnet, pre-audit.** The Soroban lending contracts are deployed on
> Stellar Testnet and covered by automated tests. The **EVM bridge and attester
> set are not deployed**, so wrap/unwrap are disabled in the frontend. **No
> external security audit has been performed.** There is no mainnet deployment.
> **Do not deposit real assets.** No hosted demo, API or dashboard exists: every
> component runs locally or on infrastructure you control.

> **Source/deployment parity:** the contracts deployed on 2026-11-04 were built
> with `soroban-sdk 27.0.6`; the current source tree pins `soroban-sdk 29.0.1`.
> A 2026-12-15 verification pass found **0/6 local WASM hashes match** the
> deployed code. The deployed contracts still run the older code until they are
> redeployed. See [`DEPLOYMENTS.md`](DEPLOYMENTS.md).

## Repositories

| Repository                                                                           | Responsibility                                                      |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| [DeFi-Lending-StellarPay](https://github.com/Zulu089017/DeFi-Lending-StellarPay)     | Original monorepo, kept as a migration reference                    |
| [StellarPay-Contracts](https://github.com/Zulu089017/StellarPay-Contracts)           | Soroban (Rust) + Solidity contracts, deploy scripts, deployment log |
| [StellarPay-Backend](https://github.com/Zulu089017/StellarPay-Backend)               | API, bridge middleware, relayer, indexer, database                  |
| [StellarPay-SDK](https://github.com/Zulu089017/StellarPay-SDK)                       | `@stellarpay/sdk` TypeScript client                                 |
| [StellarPay-Frontend](https://github.com/Zulu089017/StellarPay-Frontend)             | Next.js dashboard and wallet flows                                  |
| [StellarPay-Infrastructure](https://github.com/Zulu089017/StellarPay-Infrastructure) | Docker, Kubernetes, monitoring, CI, deploy workflow                 |

See [`repositories.md`](repositories.md) for what each one owns, what it
consumes and how they communicate.

## Guides

| Document                                                                   | Contents                                            |
| -------------------------------------------------------------------------- | --------------------------------------------------- |
| [`architecture.md`](architecture.md)                                       | Component-by-component design                       |
| [`contracts.md`](contracts.md)                                             | Contract-by-contract interface summary              |
| [`invariants.md`](invariants.md)                                           | The invariant catalogue an audit checks             |
| [`api.md`](api.md)                                                         | REST + WebSocket API reference                      |
| [`sdk.md`](sdk.md)                                                         | SDK reference                                       |
| [`deployment.md`](deployment.md)                                           | Deployment runbook                                  |
| [`e2e-testnet-flow.md`](e2e-testnet-flow.md)                               | Manual testnet walkthrough                          |
| [`release-checklist.md`](release-checklist.md)                             | Deployment, bridge, hosting, audit and CI gates     |
| [`security.md`](security.md)                                               | Threat model and open gaps                          |
| [`risk.md`](risk.md)                                                       | Oracle bounds, bad debt, circuit breakers           |
| [`rate-model.md`](rate-model.md)                                           | Interest-rate curve                                 |
| [`governance.md`](governance.md)                                           | Governance design                                   |
| [`monitoring.md`](monitoring.md)                                           | Metrics and alerts                                  |
| [`disaster-recovery.md`](disaster-recovery.md)                             | Key compromise / recovery runbook                   |
| [`audit-checklist.md`](audit-checklist.md)                                 | Pre-audit checklist                                 |
| [`stellar-integration.md`](stellar-integration.md)                         | SEP support, wallets, `stellar.toml`                |
| [`feature-evidence.md`](feature-evidence.md)                               | Feature → implementation → test → status            |
| [`verification-status.md`](verification-status.md)                         | What was executed in the last verification pass     |
| [`security-remediation-2026-12-31.md`](security-remediation-2026-12-31.md) | Security and CI changes made on 2026-12-31          |
| [`DEPLOYMENTS.md`](DEPLOYMENTS.md)                                         | Testnet addresses, WASM hashes, verification status |
| [`SECURITY.md`](SECURITY.md)                                               | Disclosure policy and audit plan                    |
| [`polyrepo.md`](polyrepo.md)                                               | How the polyrepo is split and versioned             |
| [`backlog/`](backlog/README.md)                                            | Contributor backlog                                 |
| [`FAQ.md`](FAQ.md)                                                         | Common questions                                    |
| [`DEMO.md`](DEMO.md)                                                       | Demo walkthrough                                    |
| [`ROADMAP.md`](ROADMAP.md)                                                 | Roadmap                                             |
| [`CHANGELOG.md`](CHANGELOG.md)                                             | Release history                                     |

Note on paths: this repository holds documentation only. A path like
`packages/sdk/...` or `contracts/...` refers to the repository named in
[`repositories.md`](repositories.md), not to a directory here. Links that point
at source files use the full GitHub URL.

## Verify the docs

```bash
npm run check:links      # every relative link must resolve
npm run format:check     # prettier
```

No external tooling is needed: the link checker is
[`scripts/check-links.mjs`](scripts/check-links.mjs). Both checks are configured
in CI; a `npm audit --audit-level=high` gate was added on 2026-12-13.

## Security and CI

- Dependabot and CodeQL are configured across the source repositories, and CI
  workflows run on every push and pull request.
- The audit gates in Contracts, SDK and this repository fail on high/critical
  npm advisories. Current state: 0 high/critical in every `npm audit`;
  `cargo audit` exits 0 with 15 allowed warnings and two host-only advisories
  ignored in `.cargo/audit.toml` (see
  [`verification-status.md`](verification-status.md)).
- Report vulnerabilities through [`SECURITY.md`](SECURITY.md), not public
  issues. Community participation follows
  [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- Branch protection on `main` (1 approving review, required CI/CodeQL checks,
  admins enforced, no force push or deletion), secret scanning, push protection,
  Dependabot alerts and read-only default workflow permissions are enabled and
  verified for all seven repositories. `CODEOWNERS` assigns review to
  `@ZuLu0890` and workflow actions are pinned to commit SHAs.
- See [`security-remediation-2026-12-31.md`](security-remediation-2026-12-31.md)
  for the full change list, checks and blocked items. The blocked items are the
  hosted deployment
  ([issue #82](https://github.com/Zulu089017/DeFi-Lending-StellarPay/issues/82)),
  the contract redeploy
  ([issue #14](https://github.com/Zulu089017/StellarPay-Contracts/issues/14))
  and the external audit.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

Apache-2.0 — see [`LICENSE`](LICENSE).
