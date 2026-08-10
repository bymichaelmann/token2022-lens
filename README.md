# token2022-lens

**Decoding and risk-assessment engine for SPL Token-2022 (Token Extensions) on Solana.**

```
npx token2022-lens inspect-mint <address>
npx token2022-lens risk <address>
npx token2022-lens scan-wallet <address>
```

---

## 🧭 Why token2022-lens?

SPL Token-2022 (also called Token Extensions) introduces powerful new features
— transfer fees, confidential transfers, permanent delegates, metadata pointers,
interest-bearing tokens, and more. But most existing tooling was built for the
original SPL Token program and silently misreads Token-2022 mints.

**token2022-lens** is a library-first toolkit that:

- **Correctly decodes** Token-2022 extension data from raw on-chain bytes using
  the POD layouts the program actually stores (no Borsh-style u32 option
  prefixes — an OptionalNonZeroPubkey is 32 flat bytes, all-zero means None)
- **Is verified against @solana/spl-token** — every decoder matches the
  corresponding spl-token getter on real mainnet data (PYUSD, USDC, USDT)
- **Assesses risk** using a rule-based engine — mint authority, permanent
  delegates, transfer hooks, and other red flags
- **Is fully typed** — TypeScript interfaces for every extension
- **Ships as both a library and a CLI** — `npm install token2022-lens` for
  programmatic use, or `npx lens` from the terminal
- **Is tested against raw mainnet fixtures** — base64 account data committed to
  the repo, decoded hermetically (no network calls at test time)

Built as open-source (MIT) by Michael Mann.

---

## 📦 Installation

```bash
npm install token2022-lens
```

### From source

```bash
git clone https://github.com/bymichaelmann/token2022-lens.git
cd token2022-lens
npm install && npm run build
```

---

## 🚀 CLI Usage

```
lens <command> [options]
```

### Commands

| Command            | Description                                    |
|--------------------|------------------------------------------------|
| `inspect-mint`     | Decode a Token-2022 mint with all extensions   |
| `inspect-account`  | Decode a Token-2022 token account              |
| `risk`             | Assess risk for a Token-2022 mint              |
| `scan-wallet`      | Scan a wallet for all SPL Token / Token-2022 accounts |

### Options

| Flag              | Description                                            |
|-------------------|--------------------------------------------------------|
| `-r, --rpc <url>` | Custom RPC endpoint (default: `api.mainnet-beta.solana.com`) |
| `-h, --help`      | Show help message                                      |
| `-V, --version`   | Show version number                                    |

### Examples

```bash
# Inspect a mint
lens inspect-mint EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v

# Assess risk
lens risk EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v

# Scan a wallet
lens scan-wallet 6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt
```

---

## 📚 Library API

```typescript
import {
  inspectMint,
  inspectAccount,
  scanWallet,
  assessRisk,
  createConnection,
  safeFetch,
  fetchTokenMetadata,
} from 'token2022-lens';

import type {
  DecodedMint,
  DecodedAccount,
  RiskReport,
  WalletScanResult,
} from 'token2022-lens';
```

### `inspectMint(connection, mintAddress)`

Fetches and decodes a Token-2022 or legacy SPL Token mint. Returns a
`DecodedMint` with all extensions decoded, or `null` if not found.

### Supported extensions

Mint-side (Token-2022):

| Extension | Type | Notes |
|-----------|------|-------|
| TransferFeeConfig | 1 | fixed 108-byte POD; both fees always decoded |
| MintCloseAuthority | 3 | |
| ConfidentialTransferMint | 4 | manual POD decode (no getter in spl-token 0.4.x) |
| DefaultAccountState | 6 | |
| NonTransferable | 9 | marker |
| InterestBearingConfig | 10 | incl. lastUpdateTimestamp |
| PermanentDelegate | 12 | |
| TransferHook | 14 | programId kept verbatim (System Program is valid) |
| MetadataPointer | 18 | |
| TokenMetadata | 19 | variable-length, unpacked via @solana/spl-token-metadata |
| GroupPointer | 20 | |
| ImmutableOwner / MemoTransfer / CpiGuard | 7 / 8 / 11 | markers |
| ConfidentialTransferFeeConfig | 16 | manual POD decode (129 bytes; not in spl-token 0.4.x enum) |

Account-side: TransferFeeAmount (2), ConfidentialTransferAccount (5),
NonTransferableAccount (13), ImmutableOwner, MemoTransfer, CpiGuard.

Extensions without a decoder: TransferHookAccount (15), TokenGroup (21),
TokenGroupMember (23), GroupMemberPointer (22), ScaledUiAmountConfig (25),
PausableConfig (26).

### `inspectAccount(connection, address)`

Fetches and decodes a Token-2022 or legacy token account. Returns a
`DecodedAccount` with account-level extensions, or `null` if not found.

### `assessRisk(mint: DecodedMint): RiskReport`

Analyzes a decoded mint for risk factors:

| Risk Factor                   | Severity  | Description                                      |
|-------------------------------|-----------|--------------------------------------------------|
| Mint Authority Enabled        | HIGH      | Supply can be inflated                           |
| Freeze Authority Enabled      | MEDIUM    | Accounts can be frozen                           |
| Permanent Delegate            | CRITICAL  | Irrevocable delegate can burn/transfer any amount |
| Transfer Fee Active           | MEDIUM    | Fees applied to all transfers                    |
| Transfer Hook Active          | MEDIUM    | Custom program intercepts transfers              |
| Mutable Interest Rate         | MEDIUM    | Rate authority can change yields                 |
| Confidential Transfers        | MEDIUM    | Encrypted balances, harder to audit              |
| Mint Close Authority          | MEDIUM    | Mint can be destroyed                            |
| Non-Transferable Token        | LOW       | Soul-bound, no secondary market risk             |

### `scanWallet(connection, ownerAddress)`

Scans a wallet for all token accounts across both SPL Token and Token-2022
programs. Returns a `WalletScanResult` with enriched asset data.

### `safeFetch(fetcher, retries?, initialDelay?)`

Wraps an RPC call with exponential backoff retry logic for rate limiting and
timeouts.

---

## 🧪 Fixtures

The `fixtures/` directory contains **raw mainnet account data** (base64 of
`account.data[0]`) committed as hermetic test fixtures. Tests decode these
bytes locally with the same `unpackMint` + extension getters used by
@solana/spl-token — no network access is needed at test time.

| File | Description |
|------|-------------|
| `pyusd_mint.json` | PYUSD — real Token-2022 mint (transfer fee, close authority, confidential transfer, permanent delegate, transfer hook, confidential transfer fee, metadata pointer, token metadata) |
| `usdc_mint.json` | USDC — legacy SPL token, no extensions (control) |
| `usdt_mint.json` | USDT — legacy SPL token, no extensions (control) |
| `token2022_simple_account.json` | Simple Token-2022 token account |

To refresh fixtures from mainnet:

```bash
npm run snapshot
```

---

## 🏗 Project Structure

```
token2022-lens/
├── src/
│   ├── lib/
│   │   ├── index.ts                    # Public API re-exports
│   │   ├── types.ts                    # TypeScript interfaces
│   │   ├── inspectMint.ts              # Mint decoder
│   │   ├── inspectAccount.ts           # Account decoder
│   │   ├── scanWallet.ts               # Wallet scanner
│   │   ├── risk.ts                      # Risk assessment engine
│   │   └── extensions/
│   │       ├── transferFee.ts
│   │       ├── transferHook.ts
│   │       ├── permanentDelegate.ts
│   │       ├── confidentialTransfer.ts
│   │       ├── confidentialTransferFeeConfig.ts
│   │       ├── tokenMetadata.ts
│   │       ├── nonTransferable.ts
│   │       ├── defaultAccountState.ts
│   │       ├── mintCloseAuthority.ts
│   │       ├── metadataPointer.ts
│   │       ├── interestBearing.ts
│   │       ├── groupPointer.ts
│   │       ├── immutableOwner.ts
│   │       ├── memoRequired.ts
│   │       ├── cpiGuard.ts
│   │       └── transferFeeAmount.ts
│   ├── cli/index.ts                    # CLI entry point
│   ├── utils/
│   │   ├── connection.ts               # RPC connection + retry
│   │   └── metadata.ts                 # Metaplex metadata reader
│   └── __tests__/
│       └── unit/
│           ├── connection.test.ts
│           ├── inspectMint.test.ts
│           ├── risk.test.ts
│           └── inspectAccount.test.ts
├── fixtures/                           # Golden corpus test data
├── schema/
│   └── output.schema.json              # JSON Schema for output
├── scripts/
│   └── snapshot.ts                     # Fixture capture script
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## 🔧 Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Test (hermetic, no network calls)
npm test

# Test in watch mode
npm run test:watch

# Type-check
npx tsc --noEmit
```

### Adding a new extension decoder

1. Create `src/lib/extensions/<name>.ts` with a `decode<Name>` function
2. Add the interface to `src/lib/types.ts`
3. Wire it up in `src/lib/inspectMint.ts` (or `inspectAccount.ts`)
4. Export from `src/lib/index.ts`
5. Add a fixture to `fixtures/`
6. Write tests in `src/__tests__/unit/`

---

## 📄 License

MIT — see [LICENSE](./LICENSE) for details.

Author: Michael Mann <michaelmann@disroot.org>

This is an independent, community-maintained open-source project.
