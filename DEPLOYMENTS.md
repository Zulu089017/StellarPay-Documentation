# Deployments

> Testnet contract addresses for the StellarPay protocol. Written by
> `contracts/scripts/deploy-testnet.sh` →
> `contracts/scripts/deploy-testnet.mjs`, which updates the SDK manifest and
> `stellar.toml`.
>
> **Current on-chain deployment:** 2026-11-04 (`v2`) **Previous deployment:**
> 2026-08-09 (`v1`, superseded — preserved below)
>
> **Parity warning (2026-12-13):** the source tree now pins
> `soroban-sdk 29.0.1`, while the 2026-11-04 deployment was built with
> `soroban-sdk 27.0.6`. A fresh local build produces different WASM hashes, so
> **0/6 deployed contracts match the current source**. Redeploy before claiming
> source/deployment parity.

## Current deployment — 2026-11-04

Deployed on 2026-11-04 from the then-current tree with Rust **1.91.0** /
`wasm32v1-none` and `soroban-sdk 27.0.6`, using a **new admin keypair** (so
every contract ID is new and the 2026-08-09 deployment is untouched on-chain).

**Admin:** `GC3IFSRJGLDW3LRFLTK7XA7QYZDSGTP35BD6J3PTSE3FU5BVKWA7OUPY`

### Soroban contracts (7)

| Contract               | Address                                                    | Ledger  | Installed WASM (sha256)                                            | Explorer                                                                                                                    |
| ---------------------- | ---------------------------------------------------------- | ------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `wrapped_asset` (wETH) | `CBEU47GCJ2IK3RBR2Y7Z5XVYXFIEFAKPWIO5B4IQEIZOICYM4BW6MJYC` | 5551410 | `bb1a07685315a49d1377ecf8194c88d640da34e65128789f1d3597a7dbff40fc` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CBEU47GCJ2IK3RBR2Y7Z5XVYXFIEFAKPWIO5B4IQEIZOICYM4BW6MJYC) |
| `wrapped_usdc` (wUSDC) | `CA6IYLXTUJ57X2EAZYMYN6D4EM6TE62MA72NSBHVDFVWSVWQULPO2NSO` | 5551412 | `bb1a07685315a49d1377ecf8194c88d640da34e65128789f1d3597a7dbff40fc` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CA6IYLXTUJ57X2EAZYMYN6D4EM6TE62MA72NSBHVDFVWSVWQULPO2NSO) |
| `oracle`               | `CBXHLNCRHAO6JPKEBKKKRCQUN6FQ4PAYB7FJH7BEMGANELPVBEAN34WU` | 5551414 | `70e8c5c71bd31caa70c95b0414141eb9bb36dbdc5160caee736451a5c2ac45d3` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CBXHLNCRHAO6JPKEBKKKRCQUN6FQ4PAYB7FJH7BEMGANELPVBEAN34WU) |
| `collateral_vault`     | `CC5Z2WNZD2VSAC6R2HGIHJIZY5LKSGT74SQ5SLBCHGPUS4N4G56USOXH` | 5551416 | `b99dc9e77fd69b8f5bb9033a60c17a58987a290d3075df76acab08f928470dc9` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CC5Z2WNZD2VSAC6R2HGIHJIZY5LKSGT74SQ5SLBCHGPUS4N4G56USOXH) |
| `lending_pool`         | `CCPTC2QKVXFA25CJRRQD7NZZ5WSA27EBWWJH4MFFKSM27SKNKB3H5JQL` | 5551418 | `93b934c6196871022367e120a23cab81d26c9c82a0bba8164bdc45856db9d85c` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CCPTC2QKVXFA25CJRRQD7NZZ5WSA27EBWWJH4MFFKSM27SKNKB3H5JQL) |
| `liquidation`          | `CDG34DGA3GSYVGDIEAUJVLTX2XOD2UDAEPFBH2FGG3VUEFEQVFQR5RX7` | 5551420 | `697df92e91c2f8a03e43fd3880cb69ec4ed14e0b0944c9f795f1c771c36095f6` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CDG34DGA3GSYVGDIEAUJVLTX2XOD2UDAEPFBH2FGG3VUEFEQVFQR5RX7) |
| `lending_controller`   | `CDEVH2BOD4SMPNEORPO33A47PWN6A2IBAUETSF6U4XJ6FZ7IMMVMYZUI` | 5551423 | `844c37d59213e602a6777eee1e38e4c8bcd8b8af4dc1bbfd5a7f130542c9a81f` | [Stellar Expert](https://stellar.expert/explorer/testnet/contract/CDEVH2BOD4SMPNEORPO33A47PWN6A2IBAUETSF6U4XJ6FZ7IMMVMYZUI) |

`wrapped_asset` and `wrapped_usdc` are two instances of the **same** WASM, which
is why 7 contracts share 6 distinct code hashes.

### Source ↔ deployment parity: BROKEN (2026-12-13)

The current source tree (`soroban-sdk = "=29.0.1"`, Rust 1.91.0, stellar-cli
25.2.0) builds with `cargo` (see the toolchain note below), but the resulting
WASM does not match the code installed on Testnet. Verification command:

```bash
export PATH="$HOME/.cargo/bin:$PATH"
SOROBAN_SDK_BUILD_SYSTEM_SUPPORTS_SPEC_SHAKING_V2=1 \
  cargo build --workspace --release --target wasm32v1-none --locked
node scripts/verify-deployments.mjs --wasm-dir target/wasm32v1-none/release
```

> **Toolchain gate:** `stellar contract build` (CLI 25.2.0) rejects rustc
> 1.91.0, and `soroban-sdk 29.0.1` refuses a plain `cargo build` for wasm unless
> the CI env var above is set. That env var marks a build without CLI spec
> shaking, which is acceptable for parity/hash checks but **not** for a
> production deploy — use a compatible CLI + rustc pair before redeploying.

Result (2026-12-13): all 7 contract IDs resolve on Testnet, but

```
WASM: 0/6 deployed contracts match the local build.
Deployed code differs from this working tree — redeploy before claiming parity.
```

Local build (2026-12-13) — **not deployed**, recorded in
`StellarPay-Contracts/verification/source-build.json` and checked by
`scripts/check-source-build.mjs`:

| Contract             | sha256                                                             | Size     |
| -------------------- | ------------------------------------------------------------------ | -------- |
| `collateral_vault`   | `7f147d5edb1f5484503cb680568fade0d610679f080696ddda96833a35b80b8f` | 21,293 B |
| `governance`         | `6ac44478543e1d88acd7db9773b294ad5325be2c5ae3851d777a192036a1d5bb` | 23,890 B |
| `lending_controller` | `89bc14aeb161ea22331d56bb06ec277dda2386fab8c1e0d3b47c3a79df3f5282` | 51,448 B |
| `lending_pool`       | `b056f2a97dcdda2d2aca48b049298898b2ac07a68b86d77b68fe96029527ea60` | 53,778 B |
| `liquidation`        | `640d6ac78a5a1416ef9bc4616409e4898f60d1a3633a37fa4ebf368dcb569081` | 22,098 B |
| `oracle`             | `68fda27d649cd7267259a00876420f8b6a835621227eda7e5f57c5f07e57c242` | 26,676 B |
| `rewards`            | `ed885c2360804337b23187032d0111e12a753e1d7403b3da02ee01f7f3411199` | 23,901 B |
| `wrapped_asset`      | `95bb71455f0c50d67766ea9e540a1cbbd084387acc2f738f75084f39153ea119` | 18,695 B |

Reasons the hashes differ:

1. **Toolchain and dependency bump.** The 2026-11-04 deployment used
   `soroban-sdk 27.0.6`; the source now pins `soroban-sdk 29.0.1`, which changes
   generated bytecode.
2. **Source fixes after deployment.** The liquidation threshold fix and its
   regression tests landed after 2026-11-04, so the deployed liquidation code
   predates the fix.

Redeploying requires the admin key that owns the 2026-11-04 contracts. No
redeploy was performed in this pass and no new contract IDs are claimed.

The historical 2026-11-04 result was:

```
WASM: 6/6 deployed contracts match the local build.
```

That was true for the 27.0.6 tree at the time; it is no longer true for the
current source.

### Deployment transactions (21, all successful)

| #   | Step                             | Transaction hash                                                   |
| --- | -------------------------------- | ------------------------------------------------------------------ |
| 1   | create + fund admin (friendbot)  | `c96adc85f1ecfa85dc1d3f6dcecc62bf66f4f058ed283a0529b271cd0c83154a` |
| 2   | upload `wrapped_asset.wasm`      | `2f34659dcab8c6f635daa8d93cd8ec933e8e8f0a05ad775f8a27e0253d2b8a24` |
| 3   | upload `oracle.wasm`             | `a61c1127da38ddc16c67077f9a33b470ce2e61e3d76bcac1bbb48284de616854` |
| 4   | upload `collateral_vault.wasm`   | `9983feaf94cdd69244222549700a50c0ad73874adaac0a9e0a93b385125786f5` |
| 5   | upload `lending_pool.wasm`       | `c1d7552ea2f72c4d8a6f1aca197f76c391310a3d28aed93a07360d93c4da94fd` |
| 6   | upload `liquidation.wasm`        | `3801bd4c885fa40cbc14253693042ff70bdfb96bc2d34e1aa90f50cf33e5fb3c` |
| 7   | upload `lending_controller.wasm` | `004a7255fac01472c488a25c0947e1320e12a1773d7ea3e4d5b03a38cf37dbae` |
| 8   | create `wrapped_asset`           | `7a2061c6b56c9686e1b34aeb3f6ce33c61ec2877cd5bf2b7c80c5e2cd2e1a43c` |
| 9   | create `wrapped_usdc`            | `ac09d07cff9730298e516bfcbede886e027356a2340786e0bd1f8a6c48848d1f` |
| 10  | create `oracle`                  | `714e1cd76a4cdfb9db25c05607291a816560947cf3997f2f303e2310c7ff260c` |
| 11  | create `collateral_vault`        | `bde7cbdfb7ec6717d52c7c5dd35904dda88687590184727e98271ad4226ab617` |
| 12  | create `lending_pool`            | `a65f78212558b78958f04c2eb7f33f612e95a96e09bf3f949e51fcda4330ee27` |
| 13  | create `liquidation`             | `665b85d04c30ed5004932d0d406f1ac0cbcb6adfb549e1a05b7f0549e607744c` |
| 14  | create `lending_controller`      | `d0b67da6a7fe2116c2ab5226b7c96ed3155e9cea9ac55fba4c0b5c90bc02f5db` |
| 15  | initialize wETH                  | `97c131fb11da49cf634e8525d2f9e0835997a2e2600515e67b547a45a493a67e` |
| 16  | initialize wUSDC                 | `299534bf85ac657334114775bacfec512e8c73ce515e27a7917a55d631a541e8` |
| 17  | initialize oracle                | `6712784f8741584f6eb36b79be8392f6440f4b6f92b4e7155273267049772b82` |
| 18  | initialize collateral_vault      | `83a730110d7927ababc1a01db2f67290fc07371e1d740b169c8632698fa4036e` |
| 19  | initialize lending_pool          | `449ba804b6e5dedee5142e4b36bb9e29d8b8fa18276bfaf829e53d4d756ff3fa` |
| 20  | initialize liquidation           | `cf961e3f72c589c32d68b1f0bb9a3c16a3b6334a0865689ec1b289ad9cec75a1` |
| 21  | initialize lending_controller    | `541fa30eca2a8f0e2ffe42e0376aca299cdcc7c26797e924b6250800bd3c341b` |

### Post-deploy wiring (records on-chain configuration)

`lending_controller` instance storage contains `AdminSet`, `Bridge`,
`WrappedAsset`, `LendingPool`, `CollateralVault`, `Oracle`. The pool and vault
were then configured by `contracts/scripts/e2e-testnet.mjs` (`pool.add_asset`
×3, `pool.add_operator` ×2, `vault.add_operator` ×2, `vault.set_liq_threshold`,
`wrapped_asset.set_minter`), all with transaction hashes recorded in
[`docs/verification/testnet-e2e-2026-11-04.json`](verification/testnet-e2e-2026-11-04.json).

### Live lending lifecycle — verified on testnet (2026-11-04)

A full lifecycle was executed against these addresses on 2026-11-04, before the
current source fixes; every step below is a real confirmed transaction (or a
simulation for the rejected calls). The deployed liquidation contract still
exhibits the old behaviour described below until it is redeployed. Full log:
[`docs/verification/testnet-e2e-2026-11-04.json`](verification/testnet-e2e-2026-11-04.json).

| Step                                | Result                                                                    | Evidence                 |
| ----------------------------------- | ------------------------------------------------------------------------- | ------------------------ |
| Supply 1,000 XLM collateral         | position `10_000_000_000`                                                 | `cef8de57…`              |
| Borrow 50 USDC against it           | `debt_of = 500_000_000`                                                   | `e2459a33…`              |
| Over-borrow beyond 75% LTV          | reverted; debt unchanged                                                  | simulation + state check |
| Interest accrual over ~30 ledgers   | index `1.000000540…` → `1.000000572…`, debt `500_000_000` → `500_000_014` | `7a00fefa…`              |
| Repay whole debt                    | `debt_of = 0`                                                             | `f62d7b20…`              |
| Withdraw all deposit shares         | `total_deposit` decreased                                                 | `628af2f1…`              |
| Pause controller, attempt supply    | reverted; position unchanged                                              | `e2b21f30…`              |
| Unpause                             | confirmed                                                                 | `cb14470b…`              |
| Liquidate a **solvent** position    | **succeeded** (see finding LIQ-RAW-UNITS)                                 | `0a8a4cfb…`              |
| Liquidate an **insolvent** position | **reverted** (see finding LIQ-NO-ORACLE)                                  | simulation + state check |
| Wrap with no attestations           | reverted; `total_supply` unchanged                                        | simulation               |

## Verification status (checked 2026-11-04)

| Item                                                         | Status                 | How it was checked                                                                                                                  |
| ------------------------------------------------------------ | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Admin account `GC3IFS…OUPY` exists on Stellar testnet        | ✅ verified            | Friendbot funding tx `c96adc85…`; Horizon `GET /accounts/{admin}` returns 200                                                       |
| 7 Soroban contracts created and initialized                  | ✅ verified            | 21 successful transactions; `verifyOnChain` in the deploy script requires non-empty instance storage for all 7                      |
| The contract IDs above exist in ledger state                 | ✅ verified            | `node scripts/verify-deployments.mjs` → all 7 resolve; `lastModifiedLedgerSeq` 5551410–5551423                                      |
| Deployed WASM equals this working tree's build               | ❌ **no (2026-12-12)** | `--wasm-dir` comparison: **0/6 match**. Deployed code was built with `soroban-sdk 27.0.6`; source pins 29.0.1. Redeploy required.   |
| Cross-contract wiring (pool/vault operators, minter, oracle) | ✅ verified            | `add_operator`/`set_minter` transactions listed in the e2e evidence JSON; `lending_controller` borrow→pool→vault path executed live |
| Live lending lifecycle                                       | ✅ verified            | supply → borrow → interest → repay → withdraw, plus pause and liquidation cases (table above)                                       |
| `app.spg.xyz` (hosted dashboard)                             | ❌ unavailable         | No DNS record; `spg.xyz` resolves to an unrelated third-party site. Not claimed.                                                    |
| `api.spg.xyz` (hosted API)                                   | ❌ unavailable         | No DNS record                                                                                                                       |
| `Bridge` on Sepolia / Amoy                                   | ⛔ not deployed        | Placeholder addresses only; no funded EVM deployer key and no RPC credentials were available in this environment                    |
| Independent security audit                                   | ⛔ not performed       | No auditor has reviewed this code. Nothing in this repository claims otherwise.                                                     |

Run the local stack instead of a hosted demo — see
[`README.md` → Setup](README.md#setup).

## Bridge attesters (2-of-3 threshold)

| Index | Public key                                                 |
| ----- | ---------------------------------------------------------- |
| 0     | `GBD554K4BVW67FOLY336YGA2LXTVQV3I7XHTKO3YI2BTT6Z2FA76B4LQ` |
| 1     | `GA7X4YN3PWRTGQ73C22RBOWWW4M3PKRUOILOUJHW7KGMWYYH4NF22YNU` |
| 2     | `GD6BXIKDIUKRBGNRTNSREMA7V5KBNRGJRPBLZCC4235VUZDGX5GOSPUS` |

> The attester **secret** keys live only in `contracts/.env` (gitignored) and
> are never committed. For `services/payment` use `ATTESTER_KEYS_FILE`
> (preferred) or `ATTESTER_KEYS`.

## Contracts in the workspace that are not deployed

`governance` and `rewards` are implemented and tested
(`contracts/governance/soroban`, `contracts/rewards/soroban`) but are not part
of the deployment above.

---

## Previous deployment — 2026-08-09 (superseded, still on-chain)

Preserved for history. These addresses host **older code** (verified 2026-11-01:
0/6 WASM hashes matched that working tree) and are **not** referenced by
`packages/sdk/src/manifest.json` any more. Admin: `GA6ZXOF7…PJEZY`.

| Contract               | Address                                                    | Ledger  | Installed WASM (sha256)                                            |
| ---------------------- | ---------------------------------------------------------- | ------- | ------------------------------------------------------------------ |
| `wrapped_asset` (wETH) | `CAII636MSZW643AQVYNVATNDQSSEXWDWNYKZA2J7CFYHKTCQ7IDPIGWL` | 4057465 | `98e662b3b98a378ca7bacd1267e29bc56a2bb343427b4384323a9046dab35762` |
| `wrapped_usdc` (wUSDC) | `CCVDMRJYATZE6Y4C74PA4UZREV3TWASUL34XKYJ2RJB226ZZOJYAK67M` | 4057466 | `98e662b3b98a378ca7bacd1267e29bc56a2bb343427b4384323a9046dab35762` |
| `oracle`               | `CDHO2OMTEDKURE4EWNP3QTDCGO7SGBT46BYAPJDZPR26YQPUN2D6IK7K` | 4057467 | `33c0a71f0be73c335fafaee4a651be590f61c6e1c10c25778c3d69aecf7162cc` |
| `collateral_vault`     | `CDZW33FW2PZKZGUNHOMR4U5DCSRUBI6VREZFHVMW6AULABVKSGFB7YFL` | 4057468 | `42812ae0680594b4c7d9456b6dc1a6dfeaabe0af2c5d50d112248ad1faa07b32` |
| `lending_pool`         | `CAC5WYMZJIQKPFM6FRE6GHB37MQYGBBFKOVPJ7RMV46Z3II2VVBGS5FO` | 4057469 | `6797155921a7e804d7b823cb8dba8b21b91f99f08447f846a79391f2ac857426` |
| `liquidation`          | `CD5SQP6NAG6RDPYV5FFX2A4JKSTN5D2HQH5XOVCG5X63CEWSQTIUZ4WY` | 4057470 | `0f1ea03adee0cf5d1da93f7a2617deec7f8fd57af4eb2d97e67fb1dfea30fe12` |
| `lending_controller`   | `CBNG3R6J2S4ZP7OEKIOS2JRVOJWG6YA56UR6N4Z4ZWIOH6LEX6R4NI2X` | 4057471 | `a959cbdc5f9c107231bb3970863d3f0794f95b70b43c7e74b9694539d1f81eee` |

### Why the old hashes did not match

Two independent causes, both confirmed:

1. **The code changed after the deployment.** `main` received contract changes
   between 2026-08-09 and 2026-11-01, so the deployed bytecode predates the
   working tree. The deploy script derives salts from a label
   (`sha256(saltLabel)`) that does **not** include the WASM bytes, so re-running
   it against the same admin key resumes the _old_ code instead of redeploying.
2. **Soroban WASM is not bit-reproducible across toolchains.** Bytecode embeds
   compiler-dependent data (function ordering, panic-handler metadata), so a
   different `rustc`/`soroban-sdk` combination produces a different SHA-256 even
   for identical source. Parity can only be asserted against a build made with
   the pinned toolchain (`Rust 1.91.0`, `soroban-sdk 27.0.6`), which is what CI
   and the verification command do.

The 2026-11-04 deployment avoids problem 1 by deploying under a **new admin
keypair** (new contract IDs) from the pinned toolchain, which is why parity is
now 6/6.

## EVM Testnet (Sepolia / Polygon Amoy)

| Contract | Address                                                         | Status                                                                |
| -------- | --------------------------------------------------------------- | --------------------------------------------------------------------- |
| `Bridge` | `0x0000000000000000000000000000000000000000` (not yet deployed) | ⛔ blocked — no funded deployer key or RPC credentials were available |

`Bridge.sol` compiles and its Hardhat suite passes locally; deploying it needs a
funded key and an RPC endpoint, neither of which exists in this environment. See
[`docs/verification-status.md`](verification-status.md).

---

## Web dashboard

| App           | URL                                                | Status                      |
| ------------- | -------------------------------------------------- | --------------------------- |
| **Dashboard** | local: `http://localhost:3000` after `npm run dev` | ⛔ no hosted deployment yet |

### Deploying the dashboard (Vercel)

The dashboard is a standard Next.js app in the `StellarPay-Frontend` repository
(root directory = repository root). `vercel.json` there sets:

```bash
npm ci            # install command
npm run build     # build command (= next build)
```

The SDK is installed from the vendored tarball in `vendor/`, so the Vercel build
needs no sibling checkout and no registry access.

| Variable                         | Value                                                      |
| -------------------------------- | ---------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`            | `http://localhost:4000` (local) or the deployed API URL    |
| `NEXT_PUBLIC_STELLAR_CONTROLLER` | `CDEVH2BOD4SMPNEORPO33A47PWN6A2IBAUETSF6U4XJ6FZ7IMMVMYZUI` |

Hosting requires credentials and DNS control that this environment does not
have; nothing is claimed as live until it is verified.

---

**Deployer script:** `contracts/scripts/deploy-testnet.mjs` · **Wrapper:**
`contracts/scripts/deploy-testnet.sh` · **Lifecycle run:**
`contracts/scripts/e2e-testnet.mjs` · **Network:** Stellar Testnet
(`Test SDF Network ; September 2015`) · **RPC:**
`https://soroban-testnet.stellar.org`
