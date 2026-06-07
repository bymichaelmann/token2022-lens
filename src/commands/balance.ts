import { PublicKey } from '@solana/web3.js';
import { Connection } from '@solana/web3.js';
import { safeFetch } from '../utils/connection';
import { displayBalance } from '../utils/display';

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
 * Execute the `balance` command.
 * Fetches and displays the SOL balance for a given wallet address.
 */
export async function balanceCommand(
  address: string,
  connection: Connection,
): Promise<void> {
  const pubkey = parseAddress(address);

  try {
    const balance = await safeFetch(() => connection.getBalance(pubkey));
    displayBalance(address, balance);
  } catch (err: unknown) {
    const error = err as Error;
    console.error('');
    console.error('  Error: Failed to fetch SOL balance.');

    const msg = (error.message || '').toLowerCase();
    if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('etimedout')) {
      console.error('  The request timed out. The public RPC endpoint may be');
      console.error('  rate-limited. Try again later or specify a custom RPC');
      console.error('  endpoint with the -r/--rpc flag.');
    } else {
      console.error(`  Details: ${error.message}`);
    }
    console.error('');
    process.exit(1);
  }
}
