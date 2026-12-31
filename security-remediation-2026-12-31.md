# Security and CI remediation — 2026-12-31

This record lists changes made on 2026-12-31. Each item is marked:

- **Done and checked locally** — the change exists and its local check passed.
- **Done, CI pending** — the change exists in a local commit; the GitHub check
  was not observed in this pass.
- **Blocked** — needs maintainer access, a project-owned domain, or a decision.
- **Not changed** — known gap, left open on purpose.

The changes are on branch `security/remediation-2026-12-31` in each repository
and are proposed through a pull request. CI results for the pull requests are
reported separately after the checks run.

## 1. Dependency advisories (high severity)

The high-severity `axios` (GHSA-6746-99mh-37fc, GHSA-26pv-57r2-4g6r) and `ws`
(GHSA-8862-65x6-997w, GHSA-25qv-j4h4-x525) advisories came from transitive
dependencies of `@stellar/stellar-sdk` and `ethers`. Root `overrides` now pin
`axios` to `^1.23.0` and `ws` to `^8.23.4`, and the lockfiles were regenerated.

| Repository           | Local result before | Local result after  |
| -------------------- | ------------------- | ------------------- |
| StellarPay-SDK       | 2 high (axios, ws)  | 0 high, 2 moderate  |
| StellarPay-Backend   | 2 high (axios, ws)  | 0 high, 4 moderate  |
| StellarPay-Frontend  | 5 high (axios, ws)  | 0 high, 2 moderate  |
| StellarPay-Contracts | 13 high             | 0 high, 12 moderate |

`npm audit --audit-level=high` now exits 0 locally in each repository above. The
remaining moderate findings are in dev-only tool chains (`minimatch`,
`stream-json`, `uuid`, `jayson`, `jsdiff`, and the Hardhat/ethers v5 test
stack). The Hardhat stack fix needs a breaking Hardhat 3 / toolbox 7 upgrade; it
was not done here.

## 2. Vulnerability reporting contacts

- Removed `security@spg.xyz` from `SECURITY.md` and `FAQ.md` (Documentation and
  DeFi-Lending-StellarPay). GitHub private vulnerability reporting is now the
  only channel. `spg.xyz` is not a domain this project controls.
- Removed placeholder bug-bounty payout table (`$[CRITICAL — fill in]`). The
  policy now states that no bounty programme is active.
- Removed `ORG_OFFICIAL_EMAIL = "hello@spg.xyz"` and `ORG_TWITTER = "spg_xyz"`
  from all `stellar.toml` copies and from the `deploy-testnet.mjs` template.
  `validate-sep1.py` no longer requires the email field and rejects `spg.xyz`.

## 3. GitHub governance files

- `CODEOWNERS` now exists in all seven repositories with the valid maintainer
  handle `@ZuLu0890`. The previous team handles (`@stellar-payment-gateway/*`)
  do not exist in the organisation.
- Added CodeQL workflows to `DeFi-Lending-StellarPay` (Rust + JS/TS),
  `StellarPay-Documentation` (JS/TS), and `StellarPay-Infrastructure` (JS/TS).
- Pinned third-party GitHub Actions to commit SHAs in all workflows, with the
  release tag kept in a comment.
- Added top-level `permissions: contents: read` to CI workflows that had no
  top-level permission block. Write scopes stay only on jobs that need them.

## 4. Application hardening

### Backend (`StellarPay-Backend`)

`apps/api/src/auth.ts`:

- Rejects tokens whose header algorithm is not `HS256`.
- Requires a finite numeric `exp` claim (a token without expiry is rejected).
- Requires a non-empty `sub` and a role from `{user, admin, service}`.

Tests added in `apps/api/src/tests/auth.test.ts`: expired token, non-HS256
header, unknown role, malformed segment count. Local result: 7/7 pass. Typecheck
and lint pass.

### Frontend (`StellarPay-Frontend`)

- Added `lib/wallet-validation.ts` to validate Stellar public keys, EVM
  addresses, and `chainId` before wallet data is accepted or restored from
  `localStorage`.
- `wallet-provider.tsx` now rejects malformed wallet responses on connect and
  only restores validated stored accounts.
- Tests added in `tests/wallet-validation.test.ts`. Local result: typecheck,
  lint, format check pass; 7/7 wallet tests pass.

## 5. CI and deployment status

- All seven `main` CI workflows were green at the inspected commits
  (2026-12-15). The
  `cargo check --workspace --locked --target wasm32v1-none --release` job in
  `StellarPay-Contracts` is green on `main`; the failure was on the open
  Dependabot PR that bumps `soroban-sdk` to 30.x (the build script reports:
  `soroban-sdk requires stellar-cli v30.0.0+ to build a contract`). That PR
  needs a CI toolchain update before it can pass; it was not merged.
- Open Dependabot PRs were not merged in this pass.
- Hosted deployment (issue #82) is still blocked: no project-owned domain, DNS
  control, or hosting credentials exist. Production `CORS_ORIGINS` is already
  required to be an explicit allow-list; no production URL is claimed.

## 6. GitHub security settings (configured and read back)

These settings were applied through the GitHub API with an admin token and read
back afterward for all seven repositories:

- Secret scanning: **enabled**.
- Secret scanning push protection: **enabled**.
- Dependabot security updates: **enabled**; Dependabot alerts enabled.
- Branch protection on `main`: require a pull request with 1 approving review,
  dismiss stale reviews, require the repository's CI and CodeQL checks, require
  conversation resolution, enforce for admins, block force pushes and deletions.
- Default `GITHUB_TOKEN` permissions: **read-only**; workflows cannot approve
  pull requests.
- `StellarPay-Infrastructure` `production` environment: deployment branch policy
  limited to `main`.

Remaining settings that need a maintainer decision:

- `production` environment required reviewers is not set. The sole maintainer
  cannot both submit and approve a deployment, so adding required reviewers is
  deferred until a second reviewer exists.
- Secret scanning non-provider patterns and validity checks were rejected as
  disabled by the API for these repositories and remain off.

## 7. Not done

- No contract redeployment. The 0/6 WASM parity gap between the 2026-11-04
  testnet deployment and current source remains until an authorised redeploy.
- EVM Bridge deployment remains blocked on infrastructure and attester keys.
- No independent security audit has been performed.
- No change to protocol logic or Rust contracts in this pass.
