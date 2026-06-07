import { TokenMetadata } from './metadata';

const SOL_DECIMALS = 9;

/**
 * Format a lamport amount as a human-readable SOL string.
 */
export function formatSolBalance(lamports: number): string {
  const sol = lamports / 10 ** SOL_DECIMALS;
  return `${sol.toLocaleString('en-US', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 9,
  })} SOL`;
}

/**
 * Format a raw token amount (smallest unit) into human-readable form
 * using the token's decimal places.
 */
export function formatTokenBalance(amount: string | number, decimals: number): string {
  const balance = Number(amount) / 10 ** decimals;
  return balance.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: decimals,
  });
}

// ─── Display Functions ────────────────────────────────────────────

/**
 * Print SOL balance result to stdout.
 */
export function displayBalance(address: string, balance: number): void {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════╗');
  console.log('  ║          SOL Balance Check                   ║');
  console.log('  ╚══════════════════════════════════════════════╝');
  console.log('');
  console.log(`    Address : ${address}`);
  console.log(`    Balance : ${formatSolBalance(balance)}`);
  console.log('');
}

/**
 * Print token accounts list to stdout.
 */
export function displayTokenAccounts(
  owner: string,
  accounts: Array<{
    address: string;
    mint: string;
    balance: string;
    decimals: number;
    metadata?: TokenMetadata | null;
  }>,
): void {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════╗');
  console.log('  ║          SPL Token Accounts                  ║');
  console.log('  ╚══════════════════════════════════════════════╝');
  console.log('');
  console.log(`    Wallet              : ${owner}`);
  console.log(`    Token accounts      : ${accounts.length}`);
  console.log('');

  if (accounts.length === 0) {
    console.log('    No SPL token accounts found for this wallet.');
    console.log('');
    return;
  }

  for (const [index, account] of accounts.entries()) {
    const nameTag = account.metadata
      ? `${account.metadata.name} (${account.metadata.symbol})`
      : 'Unknown token';
    console.log(`    ── Account #${index + 1} ──────────────────────────`);
    console.log(`       Token        : ${nameTag}`);
    console.log(`       Mint         : ${account.mint}`);
    console.log(`       Balance      : ${formatTokenBalance(account.balance, account.decimals)}`);
    console.log(`       Decimals     : ${account.decimals}`);
    console.log(`       Account      : ${account.address}`);
    console.log('');
  }
}

/**
 * Print token mint info to stdout.
 */
export function displayTokenInfo(
  mint: string,
  info: {
    supply: string;
    decimals: number;
    mintAuthority: string | null;
    freezeAuthority: string | null;
    isInitialized: boolean;
    metadata?: TokenMetadata | null;
  },
): void {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════╗');
  console.log('  ║          Token Info                          ║');
  console.log('  ╚══════════════════════════════════════════════╝');
  console.log('');
  console.log(`    Mint Address    : ${mint}`);
  if (info.metadata) {
    console.log(`    Name            : ${info.metadata.name}`);
    console.log(`    Symbol          : ${info.metadata.symbol}`);
  }
  console.log(`    Supply          : ${formatTokenBalance(info.supply, info.decimals)}`);
  console.log(`    Decimals        : ${info.decimals}`);
  console.log(
    `    Mint Authority  : ${info.mintAuthority || 'None (immutable)'}`,
  );
  console.log(`    Freeze Authority: ${info.freezeAuthority || 'None'}`);
  console.log(`    Initialized     : ${info.isInitialized ? 'Yes' : 'No'}`);
  if (info.metadata?.uri) {
    console.log(`    Metadata URI    : ${info.metadata.uri}`);
  }
  console.log('');
}

/**
 * Print default usage / quick-start when the CLI is invoked without arguments.
 */
export function displayHelp(): void {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════╗');
  console.log('  ║     sol-token-cli — Solana Token CLI        ║');
  console.log('  ╚══════════════════════════════════════════════╝');
  console.log('');
  console.log('  A public-good developer tool for querying Solana mainnet.');
  console.log('');
  console.log('  USAGE');
  console.log('    sol-token-cli <command> [options]');
  console.log('');
  console.log('  COMMANDS');
  console.log('    balance <address>    Check the SOL balance of a wallet');
  console.log('    tokens  <address>    List all SPL token accounts for a wallet');
  console.log('    info    <mint>       Show metadata for a token mint');
  console.log('');
  console.log('  OPTIONS');
  console.log('    -r, --rpc <url>      Custom RPC endpoint');
  console.log('    -h, --help           Show this help message');
  console.log('');
  console.log('  ENVIRONMENT');
  console.log('    SOLANA_RPC_URL       Custom RPC endpoint via env variable');
  console.log('');
  console.log('  EXAMPLES (try these on mainnet)');
  console.log('    sol-token-cli balance 6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt');
  console.log('    sol-token-cli tokens  6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt');
  console.log('    sol-token-cli info    So11111111111111111111111111111111111111112');
  console.log('    sol-token-cli info    EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
  console.log('');
  console.log('  📖  This tool is open-source (MIT) — a public good');
  console.log('      for the Solana developer community.');
  console.log('');
}
