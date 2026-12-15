# API Reference

The StellarPay API is a Fastify-based REST + WebSocket service.

- **Base URL:** `http://localhost:4000` (local). **No hosted API is deployed
  yet** — `api.spg.xyz` has no DNS record, so the production URL is not
  advertised (see [`DEPLOYMENTS.md`](DEPLOYMENTS.md)).
- **WebSocket:** `ws://localhost:4000/v1/stream`
- **Content type:** `application/json`
- **CORS:** open in dev, restricted in prod

## REST

### `GET /health`

Returns `{ ok: true, service: "spg-api" }`.

### `GET /v1/markets`

Returns a list of supported markets.

```json
[
  {
    "asset": "XLM",
    "totalSupply": "1234567890",
    "totalBorrow": "800000000",
    "borrowIndex": "1234567890123456789",
    "utilization": 0.65,
    "supplyApy": 0.034,
    "borrowApy": 0.051
  }
]
```

### `GET /v1/markets/:asset`

Single-market detail, e.g. `/v1/markets/XLM`.

### `GET /v1/stats`

Protocol totals derived from Soroban simulations plus indexed 24h activity.
`volume24hUsd` is `null` when the activity aggregation fails.

```json
{
  "source": "onchain",
  "tvlUsd": 12345.67,
  "totalBorrowUsd": 800.0,
  "utilization": 0.65,
  "markets": [],
  "volume24hUsd": 42.5,
  "wraps24h": 0,
  "unwraps24h": 0,
  "lendingEvents24h": 12,
  "updatedAt": "2026-12-12T00:00:00.000Z"
}
```

### `GET /v1/liquidatable`

Indexed borrowers whose live health factor is below `1.0`. Each entry includes
collateral, debt, `maxRepay` (50% close factor) and the USD values used. The
endpoint reads each position from Soroban; if every simulation fails it returns
`502` rather than an empty list.

### `GET /v1/history/:user`

Normalized lending, wrap, unwrap and bridge history for a Stellar account,
newest first. Entries carry `hash`, `type`, `asset`, `amount` (base units),
`timestamp`, `status`, `chain` and optional `chainId`.

### `GET /v1/positions/:user`

Reads the vault and oracle through Soroban RPC. Invalid StrKey addresses return
`400`; RPC/simulation failure returns `502`.

```json
{
  "user": "G...",
  "collateral": { "XLM": "1000000000" },
  "debt": { "USDC": "50000000" },
  "source": "onchain",
  "updatedAt": "2026-12-12T00:00:00.000Z"
}
```

### `GET /v1/health-factor/:user`

```json
{ "user": "G...", "healthFactor": 1.85, "status": "ok" }
```

### `POST /v1/quote/wrap`

```json
// request
{ "sourceChain": "ethereum", "token": "0x...", "amount": "1000000", "stellarDest": "G..." }
// response
{ "bridgeFee": "1000000", "estimatedTime": "30-90s", "rate": "1:1" }
```

### `POST /v1/quote/unwrap`

```json
// request
{ "amount": "1000000", "sourceChain": "ethereum", "sourceAddr": "0x..." }
```

### `GET /v1/wrap-events` / `GET /v1/unwrap-events` / `GET /v1/lending-events`

Lists recent protocol events (max 100). Filter lending-events with `?user=...`
and `?asset=...`.

## WebSocket

Connect to `ws://localhost:4000/v1/stream` (or the deployed API URL). The server
pushes JSON frames:

```json
{ "type": "wrap",    "data": { "id": "...", "txHash": "...", "amount": "1000000", ... } }
{ "type": "unwrap",  "data": { ... } }
{ "type": "lending", "data": { "type": "supply|borrow|repay|withdraw|liquidate", ... } }
{ "type": "bridge",  "data": { "type": "locked|burned|released", "chain": "ethereum", ... } }
```

## Error format

```json
{ "error": { "formErrors": [...], "fieldErrors": {...} } }
```

## Auth

The public API is unauthenticated today. `src/auth.ts` contains HMAC-SHA256
token helpers and API-key validation for future service-to-service use, but the
current routes do not enforce them. If `NODE_ENV=production` and `AUTH_SECRET`
is missing, the process refuses to start.
