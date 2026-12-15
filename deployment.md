# Deployment Guide

> **Current status (2026-12-12):** the Soroban contracts are deployed to Stellar
> Testnet only, with source/deployment parity **broken (0/6)** — see
> [`DEPLOYMENTS.md`](DEPLOYMENTS.md). The EVM `Bridge.sol` is **not deployed**,
> no hosted frontend or API exists, and nothing in this guide has been executed
> against mainnet. The steps below are the intended procedure; treat the mainnet
> checklist in §9 as a plan, not a record.

## 0. Prerequisites

- A Stellar keypair (use `stellar keys generate deployer`)
- Rust 1.91.0, `wasm32v1-none`, stellar CLI 25.2.0+
- Node.js 20+ and npm (each repository installs independently)
- An EVM keypair with testnet gas — only needed if you deploy the bridge, which
  is currently **not deployed anywhere**
- A Postgres database (managed or self-hosted)
- A container registry (GHCR, ECR, DockerHub, etc.)
- A Kubernetes cluster (EKS, GKE, DO, k3s, etc.)
- DNS records for the frontend and API hosts (none are configured today)

## 1. Deploy contracts

### Stellar (Soroban)

```bash
cd StellarPay-Contracts
# stellar-cli 25.2.0 rejects rustc 1.91.0; this env var enables a plain cargo
# build (no CLI spec shaking) for local/parity use. Use a compatible CLI+rustc
# pair for a real deployment.
SOROBAN_SDK_BUILD_SYSTEM_SUPPORTS_SPEC_SHAKING_V2=1 \
  cargo build --workspace --target wasm32v1-none --release
bash scripts/deploy-testnet.sh
```

The deployer (`scripts/deploy-testnet.mjs`) funds the admin via friendbot,
uploads the six WASMs, creates the seven contracts, initializes them in
dependency order, verifies each contract's on-chain instance storage, and writes
`deployments/manifest.json` and `stellar.toml`. Contract IDs are deterministic
(`salt = sha256(saltLabel)`), so re-runs resume cleanly.

To publish the addresses into sibling checkouts without copying by hand, set:

- `STELLAR_SDK_MANIFEST_PATH=/path/to/StellarPay-SDK/src/manifest.json`
- `FRONTEND_TOML_PATH=/path/to/StellarPay-Frontend/public/.well-known/stellar.toml`

Secrets (admin + 3 attester keypairs) live in `StellarPay-Contracts/.env`
(gitignored) and are auto-generated on first run. Copy the resulting IDs into
the backend and frontend environment variables as described in
[`repositories.md`](repositories.md) § Shared truth.

> ⚠️ Redeploying after a **contract code change**: the salts do not depend on
> wasm bytes, so a re-run hits "contract already exists" and resumes with the
> OLD wasm. To ship new contract code, bump the saltLabel in
> `deploy-testnet.mjs` (or use a fresh admin keypair), then re-run. This is the
> exact gap behind the current 0/6 parity.

### EVM bridge (not deployed)

`lending/evm/Bridge.sol` compiles and its 17 Hardhat tests pass, but it has no
deployment on Sepolia, Mumbai, or any mainnet. The Hardhat config defines
`sepolia` and `mumbai` networks:

```bash
cd StellarPay-Contracts
npm ci
npx hardhat run scripts/deploy.ts --network sepolia
npx hardhat run scripts/deploy.ts --network mumbai
```

Do not treat a local compile as a bridge deployment, and do not point the
attester set at an EVM chain until `DEPLOYMENTS.md` records real addresses.

## 2. Build & push images

Run from `StellarPay-Infrastructure`:

```bash
REGISTRY=ghcr.io/<your-org> TAG=0.1.0 bash scripts/build-images.sh
```

Images are built independently from each repository's `Dockerfile` (frontend,
api, bridge, indexer, relayer). Set the same `TAG` in the Kubernetes manifests.

## 3. Configure secrets

Manifests live under `StellarPay-Infrastructure/kubernetes/` (not `infra/k8s/`).
Replace the placeholder values in `00-namespace.yaml`, `01-postgres.yaml`,
`02-payment.yaml`, `03-cron.yaml`, `04-indexer.yaml`, `05-api.yaml` and
`06-web.yaml`, ideally with
[Sealed Secrets](https://github.com/bitnami-labs/sealed-secrets) or an external
secret manager. The attester keys are mounted from the `bridge-attester-keys`
Secret at `/var/run/stellarpay/attester-keys` and must match the keypairs
written to `StellarPay-Contracts/.env` by the deploy script (see §8 and
[`security.md`](security.md)).

## 4. Deploy the cluster

```bash
cd StellarPay-Infrastructure
bash scripts/deploy-k8s.sh
```

## 5. Verify

```bash
kubectl -n spg get pods
kubectl -n spg port-forward svc/api 4000:80
curl localhost:4000/health
curl localhost:4000/v1/stats
```

`/health` returns `{ "ok": true, "service": "spg-api" }`. A pod being `Ready`
only means its probes pass; it does not prove the contracts or database are
correctly wired.

## 6. Set up TLS

Install [cert-manager](https://cert-manager.io/) and a ClusterIssuer for Let's
Encrypt, then apply `kubernetes/07-ingress.yaml` once the issuer is ready. No
cluster or TLS certificate exists today.

## 7. Monitoring (optional but recommended)

- Prometheus + Grafana for metrics (`/metrics` on the indexer and API)
- Loki or Datadog for logs
- Sentry for error tracking
- A pager for `bridge` and `relayer` uptime

## 8. Key storage & attester security

### Multi-attester signing (2-of-3)

The bridge middleware uses a 2-of-3 threshold signing scheme. Each attester key
should be stored with a different security posture to achieve the staggered key
release model described in [`security.md`](security.md):

| Key                   | Storage                                                                   | Location                | Compromise risk                                         |
| --------------------- | ------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------- |
| **Attester A** (hot)  | Environment variable or Kubernetes Secret                                 | Bridge pod / cloud VM   | Low — 2-of-3 threshold means this alone is insufficient |
| **Attester B** (warm) | AWS KMS / GCP Cloud KMS / Azure Key Vault                                 | Cloud HSM-backed key    | Medium — requires cloud provider credential compromise  |
| **Attester C** (cold) | Hardware security module (YubiHSM, Ledger, or offline air-gapped machine) | Physical safe / offline | High — requires physical access                         |

**Current implementation (testnet):** the bridge service loads attester keys
from a mounted secret file (`ATTESTER_KEYS_FILE`) injected by a secrets manager
(Kubernetes Secret / Docker secret / Vault agent / Doppler), falling back to the
`ATTESTER_KEYS` env var for local development. Full **AWS KMS / GCP Cloud KMS /
Azure Key Vault**-backed signing (and hardware-backed cold storage) is a
**funded post-grant milestone**; until then this staggered posture is the target
and the secrets-file path is the minimum bar before mainnet.

**Key rotation procedure:**

1. Generate new attester keypair(s).
2. Propose bridge update via `propose_bridge(new_keys, threshold)`.
3. Wait 24h timelock (`TIMELOCK_LEDGERS = 17_280`).
4. Execute with `execute_bridge()`.
5. Update the mounted `bridge-attester-keys` Secret out-of-band and restart the
   bridge pods so `/var/run/stellarpay/attester-keys` (read from
   `ATTESTER_KEYS_FILE`) is reloaded, e.g.:

   ```bash
   kubectl create secret generic bridge-attester-keys --namespace spg \
     --from-file=attester-keys=/secure/path/attester-keys.txt \
     --dry-run=client -o yaml | kubectl apply -f -
   kubectl rollout restart deploy/bridge -n spg
   ```

6. Securely decommission old keys.

**Compromise response:** see [`disaster-recovery.md`](disaster-recovery.md) §
Scenario 3.

## 9. Mainnet checklist

None of these are done yet; they are the gate for any mainnet release.

- [ ] Redeploy contracts so source and Wasm match (parity 6/6)
- [ ] Deploy and verify `Bridge.sol` on the chosen EVM chains
- [ ] All secrets stored in external secret manager
- [ ] Admin keys held in multisig (e.g. Gnosis Safe on each chain)
- [ ] Attester set is 2-of-3 with at least one off-cloud signer (see §8)
- [ ] Oracle publishers are duplicated and rate-limited
- [ ] `Paused` is `false` on the controller
- [ ] Frontend env vars updated with mainnet addresses
- [ ] DNS + TLS live
- [ ] Health-factor circuit-breaker tested against the deployed code
- [ ] Security audit completed
