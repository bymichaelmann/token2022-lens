/**
 * Snapshot script — fetches golden corpus fixtures from Solana mainnet.
 *
 * Usage: npx tsx scripts/snapshot.ts
 *
 * Fetches real Token-2022 mints and accounts, saves them as JSON fixtures
 * for use in hermetic tests.
 *
 * Environment: SOLANA_RPC_URL (optional, defaults to public mainnet)
 */

import * as fs from 'fs';
import * as path from 'path';
import { Connection, PublicKey } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import { createConnection, safeFetch } from '../src/utils/connection';
import { inspectMint } from '../src/lib/inspectMint';
import { inspectAccount } from '../src/lib/inspectAccount';

const FIXTURES_DIR = path.resolve(__dirname, '..', 'fixtures');

interface FixtureEntry {
  name: string;
  type: 'mint' | 'account';
  address: string;
  description: string;
}

// Known Token-2022 mints on mainnet with various extensions
const FIXTURES: FixtureEntry[] = [
  {
    name: 'usdc_mint',
    type: 'mint',
    address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    description: 'USD Coin (legacy SPL token, no extensions)',
  },
  {
    name: 'wrapped_sol_mint',
    type: 'mint',
    address: 'So11111111111111111111111111111111111111112',
    description: 'Wrapped SOL (legacy SPL token, no extensions)',
  },
  {
    name: 'srnd_mint',
    type: 'mint',
    address: 'SrndkHhR7Gc2BkQtHcnbCgN3PqZx7w5u5JLkXR1N7KS',
    description: 'SmarDex Token (Token-2022, may have extensions)',
  },
  // Add more known Token-2022 mints as they are discovered
];

async function main() {
  console.log('📸 Token2022-Lens Snapshot Tool');
  console.log(`   Fixtures directory: ${FIXTURES_DIR}\n`);

  if (!fs.existsSync(FIXTURES_DIR)) {
    fs.mkdirSync(FIXTURES_DIR, { recursive: true });
  }

  const connection = createConnection();

  for (const fixture of FIXTURES) {
    console.log(`  → Fetching ${fixture.name} (${fixture.address})...`);

    try {
      let data: unknown;

      if (fixture.type === 'mint') {
        data = await safeFetch(() => inspectMint(connection, fixture.address));
      } else {
        data = await safeFetch(() => inspectAccount(connection, fixture.address));
      }

      if (!data) {
        console.error(`  ⚠  ${fixture.name}: not found`);
        continue;
      }

      // Serialize bigints as strings
      const serialized = JSON.stringify(
        data,
        (_key, value) => {
          if (typeof value === 'bigint') {
            return value.toString();
          }
          return value;
        },
        2,
      );

      const filePath = path.join(FIXTURES_DIR, `${fixture.name}.json`);
      fs.writeFileSync(filePath, serialized, 'utf-8');
      console.log(`  ✅ Saved to ${filePath}`);
    } catch (err: unknown) {
      const error = err as Error;
      console.error(`  ❌ ${fixture.name}: ${error.message}`);
    }
  }

  console.log('\n✅ Snapshot complete!');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
