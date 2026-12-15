# Community Announcements

Ready-to-post messages for sharing StellarPay in developer communities. Copy,
paste, and post!

> **Accuracy note (2026-12-15).** There is **no hosted demo** — `app.spg.xyz`
> and `api.spg.xyz` have no DNS record — so the messages below point at the
> repositories and a local run instead. Test counts are the ones executed
> locally: 130 Rust, 22 EVM, 164 backend (38 api + 57 indexer + 56 bridge + 6
> notification + 6 analytics + 1 relayer), 27 SDK and 28 frontend. The deployed
> Wasm predates the current source (parity 0/6), the EVM bridge is not deployed,
> and there has been no audit. Before posting, re-check
> [`verification-status.md`](verification-status.md) and
> [`DEPLOYMENTS.md`](DEPLOYMENTS.md).

---

## Stellar Developer Discord (#projects or #soroban)

```
🚀 StellarPay — Cross-Chain Lending on Soroban (SCF Wave 8)

Hi everyone! I've been building a cross-chain lending protocol on Soroban and
wanted to share it with the community.

🔗 Repo: https://github.com/Zulu089017/StellarPay-Documentation
▶️ Run it locally: follow the README of each repository (`npm ci && npm run dev`)

What it does:
• Wraps tokens from EVM chains into Stellar-native assets via a 2-of-3
  multi-attester bridge
• Supply, borrow, and auto-liquidate on Soroban with sub-cent fees
• 7 Soroban contracts deployed to Stellar testnet (2026-11-04; addresses and
  their verification status in DEPLOYMENTS.md)
• 130 Rust tests in the Soroban workspace + 22 EVM tests + 164 backend tests +
  27 SDK tests + 28 frontend tests
• Next.js dashboard (Next.js 16) you can run locally against the services

Stack: Rust (soroban-sdk 29.0.1 source; deployed Wasm built with 27.0.6),
Solidity (Bridge.sol), TypeScript (bridge middleware, SDK, API), Next.js 16

Honest status: testnet only, not audited, no mainnet, no hosted demo yet. The
deployed Wasm does not match the current source (parity 0/6). The project is
seeking SCF Wave 8 funding for an independent security audit and
multi-attester key storage (HSM + cold storage + hot server). All code is
open source (Apache 2.0), docs are solid, and CI runs lint, typecheck,
tests and both contract toolchains on every PR.

Would love feedback, code review, or just a ⭐ if you find it interesting!
```

---

## Stellar Community Forum / GalacticTalk

**Title:** [Project] StellarPay — cross-chain lending + automated liquidation on
Soroban

```
StellarPay is a Soroban lending protocol on Stellar Testnet. You supply
collateral, borrow against it, and monitor health factors — with Stellar's
5-second finality and sub-cent fees. The EVM bridge is planned but not deployed.

**Current state (December 2026):**
- 7 Soroban contracts deployed to Stellar Testnet on 2026-11-04
- EVM Bridge.sol with EIP-712 typed signatures (compiled and tested; not
  deployed to Sepolia/Amoy)
- Attestation verification with a 2-of-3 threshold is implemented and tested in
  the contracts; the off-chain bridge is not deployed
- 130 Rust tests, 164 backend tests, 27 SDK tests, 28 frontend tests
- Next.js dashboard + REST/WebSocket API + TypeScript SDK, all runnable
  locally
- Full documentation: architecture, invariants, threat model, deployment guide
- **Known gap:** current contract source (`soroban-sdk 29.0.1`) does not match
  the deployed WASM (`soroban-sdk 27.0.6`); parity is 0/6 until redeployed

**Not yet:** a formal audit, a mainnet deployment, a hosted demo, and a bug
bounty. The dashboard and API are meant to be run locally for now.

**Seeking SCF Wave 8 funding for:**
- An independent security audit
- Multi-attester key storage implementation (HSM, cold storage, hot server)

**Links:**
- GitHub: https://github.com/Zulu089017/StellarPay-Frontend (six repositories;
  the original monorepo is kept as a migration reference)
- Contract addresses: DEPLOYMENTS.md in StellarPay-Documentation
- Verification status: verification-status.md in StellarPay-Documentation

Happy to answer questions or take code review feedback!
```

---

## Soroban Discord (#builders or #showcase)

```
Hey Soroban builders! 👋

I built a lending protocol on Soroban and deployed it to testnet. Would love
feedback from folks who know the SDK well.

🔗 https://github.com/Zulu089017/StellarPay-Documentation

Key Soroban-specific details:
• 8 Soroban contracts in the workspace (6 core: lending_pool,
  collateral_vault, oracle with median-of-≥2-publishers pricing, liquidation
  engine, wrapped_asset, lending_controller — plus governance and rewards)
• Cross-contract calls via env.invoke_contract for wrap → mint, borrow →
  oracle.value_of + vault.deposit + pool.borrow_raw
• Ed25519 bridge attestation verification with multi-attester threshold
  (BridgeSet with Vec<BytesN<32>> + sorted-index verification)
• 130 tests in the Rust workspace, including liquidation threshold invariants
• Deterministic contract IDs with resumable deploy
• Rust stable + wasm32v1-none, soroban-sdk 29.0.1
• 7 contracts live on Testnet, but the deployed WASM predates the current
  source (soroban-sdk 27.0.6); parity is 0/6 until redeployed

If you've built on Soroban or have opinions on the contract architecture,
I'd really value your input. Also looking for early testers to run the
local lending flow on Testnet! (The EVM bridge is not deployed.)
```

---

## Ethereum / DeFi Discord

```
Built a Soroban lending protocol on Stellar Testnet:

🌉 Cross-chain wrapping is designed (lock on EVM, attestations, mint on
   Soroban) but the EVM bridge is NOT deployed yet
🔒 Bridge design: EIP-712 typed signatures on the EVM side, ed25519
   attestations on the Soroban side, 2-of-3 threshold
🧪 Soroban contracts deployed on Testnet; 130 Rust + 164 backend + 27 SDK +
   28 frontend tests passing locally

Repo: https://github.com/Zulu089017/StellarPay-Contracts
Note: the EVM bridge is not deployed yet — Bridge.sol is compiled and tested

Stack: Solidity (OZ 5.x, UUPS proxy), Rust (Soroban), TypeScript (backend,
Next.js dashboard), Postgres (indexer)

Feedback welcome — especially on the attestation model and the EIP-712
implementation!
```

---

## Twitter/X thread

```
🚀 Building a lending protocol on @StellarOrg Soroban

🧵 Here's what it does:

1/ Supply XLM/USDC as collateral and borrow against it, with per-asset LTV
   enforcement using oracle median pricing

2/ Permissionless liquidation engine using the vault's liquidation threshold

3/ 7 Soroban contracts deployed to Stellar Testnet. 130 Rust tests.

4/ Cross-chain wrapping (EVM → Stellar) is designed and tested in the
   contracts, but the bridge/attester set is not deployed yet

5/ Testnet-only and unaudited — no mainnet, no hosted demo. The deployed
   contracts predate the current source and need a redeploy.

6/ Full docs and local setup in the repo. Seeking @StellarOrg SCF support for
   an independent audit and production key storage

🔗 GitHub: https://github.com/Zulu089017/StellarPay-Contracts

RTs and ⭐ appreciated! 🙏
```

---

## GitHub Repo Settings (do this manually)

Apply these in each of the six repositories under https://github.com/Zulu089017
(use the repository name in the description):

1. **Description:** "Soroban lending protocol on Stellar Testnet — supply,
   borrow, liquidate. Cross-chain wrapping designed, bridge not deployed.
   Testnet only, pre-audit. SCF Wave 8."

2. **Website:** leave empty until a project-controlled domain is live —
   `app.spg.xyz` has no DNS record today.

3. **Topics:** `stellar` `soroban` `defi` `lending` `bridge` `cross-chain`
   `rust` `nextjs` `typescript` `solidity` `smart-contracts` `soroban-sdk`

4. **Social preview:** StellarPay-Frontend already has `og-image.svg` and
   `twitter-card.svg` in `public/` — these show when sharing the repo link.
