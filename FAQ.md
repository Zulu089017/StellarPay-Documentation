# Frequently Asked Questions

## General

**What is StellarPay?** StellarPay is a Soroban lending protocol on Stellar
Testnet. You supply collateral, borrow against it, and monitor positions with
sub-cent fees and 5-second finality. Cross-chain wrapping through an EVM bridge
is on the roadmap but **not deployed**; wrap/unwrap are disabled in the UI.

**Why Stellar instead of Ethereum L2s?** Stellar offers native sub-5-second
finality and ~$0.000005 transaction fees without requiring rollups or
sidechains. This makes it suitable for high-frequency DeFi operations like
lending and liquidation.

**Is StellarPay audited?** No. A formal third-party audit has not been performed
and no engagement is signed. The protocol is testnet-only. See
[SECURITY.md](SECURITY.md) and
[`docs/verification-status.md`](verification-status.md).

## Using the Protocol

**Can I bridge assets to Stellar?**

No. The EVM bridge and attester set are not deployed on Stellar Testnet, so the
Bridge page is disabled. Lending works directly with the assets already
configured in the pool (XLM and USDC in the UI).

**What assets are supported?**

- **Lending**: XLM and USDC on Stellar Testnet (see
  [`DEPLOYMENTS.md`](DEPLOYMENTS.md))
- **Wrapped assets**: `wETH`/`wUSDC` contracts exist on Testnet, but the bridge
  that would mint them is not deployed
- More assets can only be enabled once they are configured in the pool and vault

**What are the fees?**

- **Stellar network fee**: ~$0.000005 per transaction
- **Protocol fee**: configured on-chain (see the deployed contracts)
- **Liquidation bonus**: configured on-chain

## Lending

**How is the interest rate determined?** StellarPay uses a kinked linear
interest rate model. Below the kink the rate increases slowly; above it, it
increases steeply to incentivize repayments and new deposits. Rates are read
from the lending pool contract.

**What is the Health Factor?** Health Factor = Σ(collateral value × liquidation
threshold) / Σ(debt value), using oracle prices. If HF < 1.0, your position can
be liquidated. We recommend maintaining HF > 1.5.

**How do liquidations work?** When a borrower's HF drops below 1.0, anyone can
liquidate up to 50% of their debt. The liquidator receives the seized collateral
plus the configured bonus (minus a protocol fee). Liquidations are
permissionless and settled atomically on Soroban. Note: the contracts deployed
on Testnet predate the current liquidation fix and must be redeployed to match
the source.

## Technical

**Which wallets are supported?**

- **Stellar**: Freighter (browser extension)

**What chains are supported for bridging?** None today. Ethereum and Polygon are
the planned source chains; Solana is not implemented.

**Can I run my own bridge/indexer?** Yes! The entire stack is open source and
designed as independent services. See the [Deployment Guide](deployment.md) and
the [Developer Guide](developer-guide.md). There is no hosted dashboard or API
today — run the stack locally.

## Security

**What happens if the bridge is compromised?** The bridge uses a multi-sig
attestation model. A threshold of attesters (default 2-of-N) must sign each
cross-chain operation. Compromising one attester is insufficient.

**Is there an emergency pause?** Yes. The protocol admin can pause all
state-changing operations (supply, borrow, withdraw, repay) in case of
emergency. View functions remain accessible.

**How do I report a security vulnerability?** Do not open a public issue. Use
GitHub's private vulnerability reporting
(<https://github.com/Zulu089017/DeFi-Lending-StellarPay/security/advisories/new>).
`security@spg.xyz` is listed as a fallback, but `spg.xyz` is not a domain this
project controls, so prefer the GitHub channel. See [SECURITY.md](SECURITY.md)
for the disclosure policy.
