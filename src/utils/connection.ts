import { Connection } from '@solana/web3.js';

/**
 * Default public Solana mainnet RPC endpoint.
 * Rate-limited but freely accessible.
 */
const DEFAULT_RPC_URL = 'https://api.mainnet-beta.solana.com';

/**
 * Create a Solana JSON-RPC connection.
 * Uses the provided URL, falls back to SOLANA_RPC_URL env var,
 * then to the public mainnet endpoint.
 */
export function createConnection(rpcUrl?: string): Connection {
  const url = rpcUrl || process.env.SOLANA_RPC_URL || DEFAULT_RPC_URL;
  return new Connection(url, {
    commitment: 'confirmed',
    confirmTransactionInitialTimeout: 60_000,
  });
}

/**
 * Wraps an RPC call with retry logic.
 * Handles rate-limiting (HTTP 429) and timeouts with exponential backoff.
 *
 * @param fetcher  Async function that performs the RPC call
 * @param retries  Max number of retry attempts (default 3)
 * @param initialDelay  Initial backoff delay in ms (doubles each attempt)
 */
export async function safeFetch<T>(
  fetcher: () => Promise<T>,
  retries = 3,
  initialDelay = 1_000,
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fetcher();
    } catch (err: unknown) {
      const error = err as Error & { code?: string; status?: number };
      lastError = error;

      const message = (error.message || '').toLowerCase();

      // Rate limited — wait and retry
      if (
        message.includes('429') ||
        message.includes('too many requests') ||
        message.includes('rate limit') ||
        error.status === 429
      ) {
        const delay = initialDelay * Math.pow(2, attempt);
        console.error(
          `  ⚠ Rate limited. Retrying in ${delay}ms... (attempt ${attempt + 1}/${retries})`,
        );
        await sleep(delay);
        continue;
      }

      // Timeout — wait and retry
      if (
        message.includes('timeout') ||
        message.includes('timed out') ||
        message.includes('etimedout') ||
        error.code === 'ETIMEDOUT' ||
        error.code === 'ECONNRESET'
      ) {
        const delay = initialDelay * Math.pow(2, attempt);
        console.error(
          `  ⚠ Request timed out. Retrying in ${delay}ms... (attempt ${attempt + 1}/${retries})`,
        );
        await sleep(delay);
        continue;
      }

      // Non-retryable error — rethrow immediately
      throw error;
    }
  }

  // All retries exhausted
  throw lastError || new Error('RPC request failed after all retry attempts');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
