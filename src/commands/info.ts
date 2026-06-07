import { Connection, PublicKey } from '@solana/web3.js';
import { getMint } from '@solana/spl-token';
import { safeFetch } from '../utils/connection';
import { fetchTokenMetadata } from '../utils/metadata';
import { displayTokenInfo } from '../utils/display';

/**
 * Validate a mint address string and return a PublicKey.
 * Exits with a clear error message on invalid input.
 */
function parseMintAddress(mint: string): PublicKey {
  try {
    return new PublicKey(mint);
  } catch {
    console.error('');
    console.error('  Error: Invalid Solana mint address.');
    console.error(`    Received: "${mint}"`);
    console.error('    Solana addresses are base58-encoded, 32–48 character strings.');
    console.error('    Example: So11111111111111111111111111111111111111112 (Wrapped SOL)');
    console.error('');
    process.exit(1);
  }
}

/**
 * Execute the `info` command.
 * Fetches and displays token metadata for a given SPL token mint address.
 */
export async function infoCommand(
  mint: string,
  connection: Connection,
): Promise<void> {
  const mintPubkey = parseMintAddress(mint);

  try {
    // Fetch mint account info from the SPL Token program
    const mintInfo = await safeFetch(() => getMint(connection, mintPubkey));

    // Attempt to fetch on-chain metadata (name, symbol) — best-effort
    const metadata = await fetchTokenMetadata(connection, mintPubkey);

    displayTokenInfo(mint, {
      supply: mintInfo.supply.toString(),
      decimals: mintInfo.decimals,
      mintAuthority: mintInfo.mintAuthority?.toBase58() ?? null,
      freezeAuthority: mintInfo.freezeAuthority?.toBase58() ?? null,
      isInitialized: mintInfo.isInitialized,
      metadata,
    });
  } catch (err: unknown) {
    const error = err as Error;
    console.error('');
    console.error('  Error: Failed to fetch token info.');

    const msg = (error.message || '').toLowerCase();

    if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('etimedout')) {
      console.error('  The request timed out. The public RPC endpoint may be');
      console.error('  rate-limited. Try again later or specify a custom RPC');
      console.error('  endpoint with the -r/--rpc flag.');
    } else if (
      msg.includes('account does not exist') ||
      msg.includes('account not found') ||
      msg.includes('could not find')
    ) {
      console.error('  No token mint found at this address.');
      console.error('  Please verify the mint address is correct.');
    } else {
      console.error(`  Details: ${error.message}`);
    }
    console.error('');
    process.exit(1);
  }
}
