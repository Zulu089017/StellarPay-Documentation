# Repositories and their contracts

The project is six independent repositories. Each one builds, tests and deploys
on its own. Nothing is imported across repository boundaries: they communicate
over the chain, the API, versioned packages and container images.

## Ownership

| Repository     | Owns                                                                                                  | Does not own                                 |
| -------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Contracts      | Soroban crates, `Bridge.sol`, deploy/verify scripts, `deployments/manifest.json`, deployment evidence | Off-chain code, UI                           |
| Backend        | REST + WS API, bridge middleware, relayer, indexer, reconciler, Prisma schemas                        | Chain logic, contract addresses' truth       |
| SDK            | `@stellarpay/sdk`: contract calls, API reads, event stream, published manifest copy                   | UI, services                                 |
| Frontend       | Next.js dashboard, wallet connection, transaction signing UI                                          | Business logic, chain writes outside signing |
| Documentation  | Architecture, API, contracts, security, deployment guides, this map                                   | Code                                         |
| Infrastructure | Compose stack, Kubernetes manifests, monitoring, image build and deploy scripts                       | Application source, secrets                  |

## Interfaces (what one repo may rely on)

| From → To            | Interface                                                                                                                                                           | Version / stability                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Frontend → Backend   | HTTP `GET /v1/markets`, `/v1/stats`, `/v1/positions/:user`, `/v1/health-factor/:user`, `/v1/history/:user`, `/v1/liquidatable`, `POST /v1/quote/*`; WS `/v1/stream` | API is additive; breaking change = `/v2`      |
| Frontend → SDK       | `@stellarpay/sdk` npm package (vendored tarball until published)                                                                                                    | SemVer; breaking change = major               |
| Frontend → Contracts | Soroban transactions signed by the user's wallet                                                                                                                    | Contract ABI + deployed IDs                   |
| Backend → Contracts  | Soroban RPC `simulateTransaction`, `getEvents`; EVM `eth_getLogs`                                                                                                   | Contract ABI + deployed IDs                   |
| Backend → Frontend   | CORS origins (`CORS_ORIGINS`) must include the frontend origin                                                                                                      | Config                                        |
| SDK → Backend        | Same REST/WS endpoints as the frontend                                                                                                                              | Same as above                                 |
| Contracts → SDK/Apps | `deployments/manifest.json` (contract IDs) copied into the SDK manifest                                                                                             | Deployment record, never hand-edited          |
| All → Documentation  | Human-readable specs                                                                                                                                                | No runtime dependency                         |
| All → Infrastructure | Container image (tag) and the environment variable names in each `.env.example`                                                                                     | Image tag + env contract; breaking = new name |

## Shared truth

Contract addresses have exactly one source of truth: the deploy script in
**StellarPay-Contracts** writes `deployments/manifest.json`. Operators copy it
into the SDK (`src/manifest.json`) and into the frontend/backend environment
variables. A redeploy is therefore a three-repository change, by design.

## Update protocol

1. **Contracts** change: deploy, record the new manifest, then update the SDK
   and the backend/frontend env values in the same release window.
2. **API** change: additive by default. A breaking change adds `/v2` and the
   frontend stays on `/v1` until it is updated.
3. **SDK** change: patch/minor is safe; major requires a frontend pull request
   that bumps the vendored tarball.
4. **Frontend** change: independent, deploys to Vercel on merge.
5. **Infrastructure** change: a new image tag or a new environment variable is a
   three-step release — publish the image, set the Secret value, roll the
   deployment with the new tag.

`#` Never let a repository read a file from another repository's checkout at
build time. The vendored SDK tarball is the only exception, and it is a packed
artifact, not a source path.
