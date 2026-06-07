import { Connection, PublicKey } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { safeFetch } from '../utils/connection';
import { fetchTokenMetadata, TokenMetadata } from '../utils/metadata';
import { displayTokenAccounts } from '../utils/display';

/**
 * Validate a Solana address string and return a PublicKey.
 * Exits with a clear error message on invalid input.
 */
function parseAddress(address: string): PublicKey {
  try {
    return new PublicKey(address);
  } catch {
    console.error('');
    console.error('  Error: Invalid Solana address.');
    console.error(`    Received: "${address}"`);
    console.error('    Solana addresses are base58-encoded, 32–48 character strings.');
    console.error('');
    process.exit(1);
  }
}

/**
 * Execute the `tokens` command.
 * Fetches and displays all SPL token accounts owned by a wallet.
 * Enriches each account with on-chain metadata (name, symbol) when available.
 */
export async function tokensCommand(
  address: string,
  connection: Connection,
): Promise<void> {
  const pubkey = parseAddress(address);

  try {
    // Fetch all parsed token accounts for this owner
    const response = await safeFetch(() =>
      connection.getParsedTokenAccountsByOwner(pubkey, { programId: TOKEN_PROGRAM_ID }),
    );

    const rawAccounts = response.value;

    if (rawAccounts.length === 0) {
      displayTokenAccounts(address, []);
      return;
    }

    // Collect unique mint addresses
    const mintSet = new Set<string>();
    for (const acct of rawAccounts) {
      mintSet.add(acct.account.data.parsed.info.mint);
    }
    const mints = [...mintSet];

    // Fetch metadata for each unique mint (in parallel, fail silently)
    const metadataResults = await Promise.allSettled(
      mints.map(async (mintStr) => {
        const mintPubkey = new PublicKey(mintStr);
        const metadata = await fetchTokenMetadata(connection, mintPubkey);
        return { mint: mintStr, metadata };
      }),
    );

    const metadataMap = new Map<string, TokenMetadata | null>();
    for (const result of metadataResults) {
      if (result.status === 'fulfilled' && result.value) {
        metadataMap.set(result.value.mint, result.value.metadata);
      }
    }

    // Build the output list
    const accounts = rawAccounts.map((account) => {
      const mintStr: string = account.account.data.parsed.info.mint;
      return {
        address: account.pubkey.toBase58(),
        mint: mintStr,
        balance: account.account.data.parsed.info.tokenAmount.amount,
        decimals: account.account.data.parsed.info.tokenAmount.decimals,
        metadata: metadataMap.get(mintStr) ?? null,
      };
    });

    displayTokenAccounts(address, accounts);
  } catch (err: unknown) {
    const error = err as Error;
    console.error('');
    console.error('  Error: Failed to fetch token accounts.');

    const msg = (error.message || '').toLowerCase();
    if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('etimedout')) {
      console.error('  The request timed out. The public RPC endpoint may be');
      console.error('  rate-limited. Try again later or specify a custom RPC');
      console.error('  endpoint with the -r/--rpc flag.');
    } else if (msg.includes('account not found') || msg.includes('could not find')) {
      console.error('  The account was not found on Solana mainnet.');
      console.error('  Please verify the address is correct.');
    } else {
      console.error(`  Details: ${error.message}`);
    }
    console.error('');
    process.exit(1);
  }
}
