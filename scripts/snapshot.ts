/**
 * Snapshot script — fetches raw mainnet account data as hermetic fixtures.
 *
 * Usage: npx tsx scripts/snapshot.ts
 *
 * Fetches the RAW account data (base64 of account.data[0]) for a curated list
 * of real mainnet mints and saves them as { address, owner, data } JSON
 * fixtures. Tests then decode these raw bytes locally (no network at test time).
 *
 * Environment: SOLANA_RPC_URL (optional, defaults to public mainnet)
 */

import * as fs from 'fs';
import * as path from 'path';
import { Connection, PublicKey } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { createConnection, safeFetch } from '../src/utils/connection';

const FIXTURES_DIR = path.resolve(__dirname, '..', 'fixtures');

interface FixtureEntry {
  name: string;
  address: string;
  owner: PublicKey;
  description: string;
}

// Curated real mainnet accounts (raw bytes are committed and tested hermetically)
const FIXTURES: FixtureEntry[] = [
  {
    name: 'pyusd_mint',
    address: '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo',
    owner: TOKEN_2022_PROGRAM_ID,
    description: 'PYUSD (Token-2022: transfer fee, close authority, confidential transfer, permanent delegate, transfer hook, confidential transfer fee, metadata pointer, token metadata)',
  },
  {
    name: 'usdc_mint',
    address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    owner: TOKEN_PROGRAM_ID,
    description: 'USDC (legacy SPL Token program, no extensions — control)',
  },
  {
    name: 'usdt_mint',
    address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    owner: TOKEN_PROGRAM_ID,
    description: 'USDT (legacy SPL Token program, no extensions — control)',
  },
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
      const accountInfo = await safeFetch(() =>
        connection.getAccountInfo(new PublicKey(fixture.address)),
      );

      if (!accountInfo) {
        console.error(`  ⚠  ${fixture.name}: not found`);
        continue;
      }

      const data = Buffer.from(accountInfo.data).toString('base64');

      const fixtureJson = {
        address: fixture.address,
        owner: accountInfo.owner.toBase58(),
        data,
        description: fixture.description,
      };

      const filePath = path.join(FIXTURES_DIR, `${fixture.name}.json`);
      fs.writeFileSync(filePath, JSON.stringify(fixtureJson, null, 2), 'utf-8');
      console.log(`  ✅ Saved ${accountInfo.data.length} bytes to ${filePath}`);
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
