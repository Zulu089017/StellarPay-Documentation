# SDK Reference

`@stellarpay/sdk` is the official TypeScript client. Current version: **0.3.0**,
not published to npm (install from the packed tarball in the StellarPay-SDK
repository or the frontend's `vendor/` directory).

## Install

```bash
npm install @stellarpay/sdk @stellar/stellar-sdk ethers
```

## Initialize (browser wallet)

```ts
import { StellarPay } from "@stellarpay/sdk";

const spg = new StellarPay({
  stellar: {
    rpc: "https://soroban-testnet.stellar.org", // Soroban RPC, not Horizon
    networkPassphrase: "Test SDF Network ; September 2015",
    contracts: manifest.stellar.contracts, // from @stellarpay/sdk/manifest
    address: walletPublicKey,
    signer: {
      publicKey: () => walletPublicKey,
      signTransaction: (xdr, opts) => freighter.signTransaction(xdr, opts),
    },
  },
  evm: {}, // only needed when an EVM bridge is deployed
  api: "http://localhost:4000",
});
```

For server-side use, replace `signer`/`address` with `secretKey`. Never put a
secret key in a `NEXT_PUBLIC_*` variable or browser bundle.

> `api` points at a **locally running** API: there is no hosted deployment. The
> default contract addresses come from `src/manifest.json`, which is regenerated
> by the contracts deploy script.

## Wrap / unwrap (disabled until the bridge is deployed)

```ts
const { sourceTx, stellarTx } = await spg.wrap({
  sourceChain: "ethereum",
  token: "0x…", // source token address
  amount: "100000000", // base units on the source chain
  stellarDest: spg.stellar.publicKey,
});
```

`wrap` requires an `evmSigner` and a non-zero bridge address; otherwise it
throws `No bridge is deployed on <chain>`. The EVM bridge is **not deployed on
Testnet**, so these calls cannot succeed today. Unwrap signs a Soroban `unwrap`
call and returns the transaction hash and nonce.

## Lend / borrow

```ts
// Lend to the pool (share-based; returns the shares minted)
const { shares } = await spg.supplyLiquidity("XLM", "1000000000");
// Redeem pool shares for the underlying asset (returns the amount received)
const { amount } = await spg.withdrawLiquidity("XLM", shares);

// Post / release collateral in the lending controller
await spg.supplyCollateral("XLM", "1000000000");
const { amount: released } = await spg.withdrawCollateral("XLM", "1000000000");

await spg.borrow({
  collateralAsset: "XLM",
  collateralAmount: "1000000000",
  debtAsset: "USDC",
  borrowAmount: "50000000",
});
await spg.repay("USDC", "50000000");
```

`supply`/`withdraw` remain as deprecated aliases for `supplyCollateral` /
`withdrawCollateral`, so existing callers keep working; new code should use the
four explicit methods.

## Liquidate

```ts
await spg.liquidate({
  borrower: "G...",
  debtAsset: "USDC",
  collateralAsset: "XLM",
  repayAmount: "25000000",
});
```

## Reads

```ts
const markets = await spg.getOnchainMarkets(["XLM", "USDC"]);
const position = await spg.getOnchainPosition("G...");
const { healthFactor, status } = await spg.getOnchainHealthFactor("G...");
```

On-chain reads simulate Soroban calls; they throw rather than returning
fabricated data when the RPC is unavailable. `markets()`, `positions(user)` and
`healthFactor(user)` are API-backed fallbacks.

## Streaming

```ts
const unsubscribe = spg.stream((event) => console.log(event.type, event.data));
```

Events come from the backend WebSocket (`/v1/stream`); the client reconnects
with backoff.

## Contract addresses

`src/manifest.json` holds the deployed Testnet contract IDs and the Soroban RPC
URL. It is written by the StellarPay-Contracts deploy script. The manifest is
copied into `dist/` at build time.
