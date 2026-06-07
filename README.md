# sol-token-cli

**A public-good CLI tool for the Solana developer community.**

Query SPL token accounts, SOL balances, and token metadata on Solana mainnet — from your terminal.

```
npx sol-token-cli balance 6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt
npx sol-token-cli tokens  6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt
npx sol-token-cli info    EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
```

---

## 🧭 Why this tool?

Solana developers frequently need quick, scriptable access to on-chain token
data — checking wallet balances, auditing token accounts, or inspecting mint
metadata. While block explorers exist, they are not always available in
terminal workflows, CI/CD pipelines, or automation scripts.

**sol-token-cli** fills that gap. It is:

- **Lightweight** — no heavy frameworks, no GUI, just JSON-RPC calls
- **Reliable** — retry logic with exponential backoff for rate-limited public
  RPC endpoints
- **Human-friendly** — formatted console output with colors and clear labels
- **Scriptable** — returns exit codes and logs to stdout/stderr for programmatic
  use
- **Open-source (MIT)** — free for everyone, forever

This tool was built as a **public good** for the Solana ecosystem. We are
to continue building free, open-source developer infrastructure.

---

## 📦 Installation

### Via npm (recommended)

```bash
npm install -g sol-token-cli
```

### From source

```bash
git clone https://github.com/your-org/sol-token-cli.git
cd sol-token-cli
npm install && npm run build
npm start -- balance <address>
```

---

## 🚀 Usage

```
sol-token-cli <command> [options]
```

### Commands

| Command     | Description                                |
|-------------|--------------------------------------------|
| `balance`   | Check the SOL balance of a wallet address  |
| `tokens`    | List all SPL token accounts for a wallet   |
| `info`      | Show metadata for an SPL token mint        |

### Options

| Flag              | Description                                            |
|-------------------|--------------------------------------------------------|
| `-r, --rpc <url>` | Custom RPC endpoint (default: `api.mainnet-beta.solana.com`) |
| `-h, --help`      | Show help message                                      |
| `-V, --version`   | Show version number                                    |

### Environment

- `SOLANA_RPC_URL` — set a custom RPC endpoint (overrides the default, can be
  overridden by `--rpc`)

---

## 💡 Examples

### Check SOL balance

```bash
sol-token-cli balance 6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt
```

Output:
```
  ╔══════════════════════════════════════════════╗
  ║          SOL Balance Check                   ║
  ╚══════════════════════════════════════════════╝

    Address : 6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt
    Balance : 1.234567890 SOL
```

### List token accounts

```bash
sol-token-cli tokens 6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt
```

Output:
```
  ╔══════════════════════════════════════════════╗
  ║          SPL Token Accounts                  ║
  ╚══════════════════════════════════════════════╝

    Wallet              : 6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt
    Token accounts      : 3

    ── Account #1 ──────────────────────────
       Token        : Wrapped SOL (SOL)
       Mint         : So11111111111111111111111111111111111111112
       Balance      : 0.50
       Decimals     : 9
       Account      : ...

    ── Account #2 ──────────────────────────
       Token        : USD Coin (USDC)
       Mint         : EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
       Balance      : 100.00
       Decimals     : 6
       Account      : ...
```

### Show token info

```bash
sol-token-cli info EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
```

Output:
```
  ╔══════════════════════════════════════════════╗
  ║          Token Info                          ║
  ╚══════════════════════════════════════════════╝

    Mint Address    : EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
    Name            : USD Coin
    Symbol          : USDC
    Supply          : 100,000,000.00
    Decimals        : 6
    Mint Authority  : None (immutable)
    Freeze Authority: None
    Initialized     : Yes
```

### Use a custom RPC endpoint

```bash
sol-token-cli --rpc https://your-custom-rpc.com balance <address>
# or
SOLANA_RPC_URL=https://your-custom-rpc.com sol-token-cli balance <address>
```

---

## 🌐 Public RPC & Rate Limiting

By default, the tool uses the public Solana mainnet RPC endpoint
(`api.mainnet-beta.solana.com`). This endpoint is **rate-limited** to ensure
fair usage. The tool includes automatic retry with exponential backoff:

1. If a **429 (Too Many Requests)** or timeout error is detected,
   the tool waits `1s` before retrying.
2. If it fails again, it waits `2s`, then `4s`, up to 3 attempts.
3. After exhausting retries, a clear error message is shown.

For production or frequent use, provide a dedicated RPC endpoint via the
`--rpc` flag or `SOLANA_RPC_URL` environment variable.

---

## 🛠 Technical Architecture

```
sol-token-cli/
├── package.json          # Dependencies & scripts
├── tsconfig.json         # TypeScript configuration
├── README.md             # This file
├── src/
│   ├── index.ts          # CLI entry point (Commander setup)
│   ├── commands/
│   │   ├── balance.ts    # SOL balance command
│   │   ├── tokens.ts     # Token accounts command
│   │   └── info.ts       # Token info command
│   └── utils/
│       ├── connection.ts # RPC connection + retry logic
│       ├── metadata.ts   # Metaplex metadata fetching & parsing
│       └── display.ts    # Output formatting helpers
```

### Dependencies

| Package                 | Purpose                                   |
|-------------------------|-------------------------------------------|
| `@solana/web3.js`       | Solana JSON-RPC connection & helpers      |
| `@solana/spl-token`     | Mint info, token account queries          |
| `commander`             | CLI argument parsing & help output        |

### Metadata Resolution

Token names and symbols are resolved from the **Metaplex Token Metadata**
program (`metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s`). The tool derives the
metadata PDA for each mint using `findProgramAddressSync` with the standard seed
`["metadata", programId, mint]`, then parses the Borsh-serialized `Data` struct
to extract `name`, `symbol`, and `uri`. Metadata fetching is best-effort —
if no metadata account exists or parsing fails, the tool gracefully falls back
to displaying "Unknown token".

---

## 🧪 Test Addresses

The following real Solana mainnet addresses are included in examples and can be
used for testing:

| Type        | Address                                                                 |
|-------------|-------------------------------------------------------------------------|
| Wallet      | `6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt`                        |
| Mint (SOL)  | `So11111111111111111111111111111111111111112` (Wrapped SOL)             |
| Mint (USDC) | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` (USD Coin)             |

---

## 🤝 Contributing

Contributions are welcome! This is a community-maintained public good.

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Open a Pull Request

Please ensure tests pass and the output format is consistent.

---

## 📄 License

MIT — see [LICENSE](./LICENSE) for details.

---

