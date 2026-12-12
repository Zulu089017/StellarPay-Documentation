# Demo Script — StellarPay Lending on Testnet

> **Duration:** 3–5 minutes **Recording tool:** Loom, OBS, or QuickTime
>
> **There is no hosted demo and no recorded video yet.** `app.spg.xyz` has no
> DNS record. The dashboard must be run locally and the recording (if made) must
> show a local instance. Nothing below claims a live hosted URL.

## What the demo can and cannot show

Can show:

- The dashboard reading on-chain markets, utilization, stats and positions from
  Stellar Testnet
- A Freighter wallet connected to Testnet
- Supply, borrow, repay and withdraw signing real Soroban transactions
- The liquidation monitor listing positions with health factor < 1
- The `/bridge` page explaining that the bridge is not deployed (wrap/unwrap
  disabled)

Cannot show:

- A cross-chain wrap or unwrap (no EVM bridge or attester set is deployed)
- A hosted deployment
- The liquidation threshold fix live on-chain (deployed code predates it; see
  [`DEPLOYMENTS.md`](DEPLOYMENTS.md))

## Setup

```bash
# terminal 1 — Postgres + Redis (from StellarPay-Infrastructure)
cd StellarPay-Infrastructure
cp .env.example .env
npm run dev:up

# terminal 2 — backend (API on :4000)
cd StellarPay-Backend
npm ci
npm run prisma:generate
cp apps/api/.env.example apps/api/.env
npm run prisma:db:push -w @stellarpay/api
npm run dev:api

# terminal 3 — frontend (dashboard on :3000)
cd StellarPay-Frontend
npm ci
cp .env.example .env.local           # NEXT_PUBLIC_API_URL=http://localhost:4000
npm run dev
```

Install Freighter, switch it to **Testnet**, and fund the account with Friendbot
(`https://friendbot.stellar.org/?addr=<public-key>`).

## Scene-by-scene script

### Scene 1 — Intro (30s)

- **Show:** Local landing page (`http://localhost:3000`)
- **Say:** "StellarPay is a Soroban lending protocol on Stellar Testnet. You
  supply collateral, borrow against it, and monitor health factors at sub-cent
  fees. The EVM bridge is not deployed yet, so this walkthrough covers the
  lending side."

### Scene 2 — Dashboard (45s)

- **Show:** `/dashboard` — stats, markets table, utilization chart, live event
  feed, positions at risk
- **Say:** "Every number here is read from the deployed contracts or the
  indexer. TVL and utilization come from Soroban simulations; the event feed
  streams indexed lending activity."

### Scene 3 — Connect and supply (60s)

- **Show:** Click **Connect Freighter**, then `/lend`
- **Say:** "Freighter must be on Testnet; the app rejects mainnet."
- **Show:** Enter a small XLM amount, submit, approve in Freighter, then open
  the transaction in Stellar Expert

### Scene 4 — Borrow and position (60s)

- **Show:** Borrow USDC against the supplied XLM; point out APY, LTV and the
  health factor read from the chain
- **Say:** "The position card reads collateral, debt and health factor directly
  from the vault and oracle contracts."

### Scene 5 — Repay / withdraw (45s)

- **Show:** Repay part of the debt, then withdraw available collateral
- **Say:** "Repay and withdraw are also wallet-signed Soroban calls."

### Scene 6 — Bridge status (30s)

- **Show:** `/bridge`
- **Say:** "The bridge UI is deliberately disabled: no EVM bridge or attester
  set is deployed on Testnet. Wrap and unwrap cannot succeed, and the page says
  so instead of faking a success."

### Scene 7 — Verification (30s)

- **Show:** `docs/verification-status.md` and `DEPLOYMENTS.md`
- **Say:** "The contracts are deployed on Testnet, but the current source was
  built with a newer Soroban SDK than the deployment. Parity is currently 0/6
  and a redeploy is required before claiming parity. There has been no external
  audit."

## After recording

1. Upload to YouTube (unlisted) or Loom
2. Update the README video placeholder with the actual URL
3. Do not describe the bridge as working in the video description
