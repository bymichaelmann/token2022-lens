import { Connection, PublicKey } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { inspectAccount } from './inspectAccount';
import { inspectMint } from './inspectMint';
import { fetchTokenMetadata } from '../utils/metadata';
import type { WalletScanResult, WalletAsset } from './types';

/**
 * Scan a wallet address for all SPL Token and Token-2022 accounts.
 *
 * Fetches all token accounts from both programs, then enriches each
 * with mint metadata (name/symbol) and extension data.
 */
export async function scanWallet(
  connection: Connection,
  ownerAddress: string,
): Promise<WalletScanResult> {
  const ownerPubkey = new PublicKey(ownerAddress);

  // Fetch token accounts from both programs
  const [legacyAccounts, token2022Accounts] = await Promise.all([
    connection.getTokenAccountsByOwner(ownerPubkey, {
      programId: TOKEN_PROGRAM_ID,
    }),
    connection.getTokenAccountsByOwner(ownerPubkey, {
      programId: TOKEN_2022_PROGRAM_ID,
    }),
  ]);

  const allAccounts = [
    ...legacyAccounts.value.map((v) => ({
      pubkey: v.pubkey,
      account: v.account,
      programId: TOKEN_PROGRAM_ID.toBase58(),
    })),
    ...token2022Accounts.value.map((v) => ({
      pubkey: v.pubkey,
      account: v.account,
      programId: TOKEN_2022_PROGRAM_ID.toBase58(),
    })),
  ];

  const assets: WalletAsset[] = [];

  for (const { pubkey, account, programId } of allAccounts) {
    try {
      const decoded = await inspectAccount(connection, pubkey.toBase58());
      if (!decoded) continue;

      // Fetch mint metadata
      const mintPubkey = new PublicKey(decoded.mint);
      let name: string | null = null;
      let symbol: string | null = null;

      try {
        const metadata = await fetchTokenMetadata(connection, mintPubkey);
        if (metadata) {
          name = metadata.name || null;
          symbol = metadata.symbol || null;
        }
      } catch {
        // Silent fallback
      }

      // If no Metaplex metadata, try inspecting the mint for Token-2022 metadata
      if (!name && !symbol) {
        try {
          const mintInfo = await inspectMint(connection, decoded.mint);
          if (mintInfo) {
            // Check metadataPointer for on-chain metadata
            // Full TokenMetadata decoding would require additional parsing
            // For now, we still rely on Metaplex as LEGACY fallback
          }
        } catch {
          // Silent
        }
      }

      assets.push({
        mint: decoded.mint,
        account: decoded.address,
        amount: decoded.amount,
        decimals: 0, // We'd need to fetch the mint for decimals
        symbol,
        name,
        extensions: decoded.extensions,
      });
    } catch {
      // Skip accounts that fail to decode
    }
  }

  // Fetch mint info for decimals — batch by unique mints
  const uniqueMints = [...new Set(assets.map((a) => a.mint))];
  const decimalsMap = new Map<string, number>();

  await Promise.all(
    uniqueMints.map(async (mint) => {
      try {
        const info = await inspectMint(connection, mint);
        if (info) {
          decimalsMap.set(mint, info.decimals);
        }
      } catch {
        decimalsMap.set(mint, 0);
      }
    }),
  );

  for (const asset of assets) {
    asset.decimals = decimalsMap.get(asset.mint) ?? 0;
  }

  return {
    ownerAddress,
    totalAssets: assets.length,
    assets,
  };
}
