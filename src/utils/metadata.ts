import { Connection, PublicKey } from '@solana/web3.js';

/**
 * The Metaplex Token Metadata program ID.
 * Used to derive metadata PDAs for SPL token mints.
 */
const TOKEN_METADATA_PROGRAM_ID = new PublicKey(
  'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s',
);

/**
 * Human-readable token metadata (name, symbol, URI).
 */
export interface MetaplexTokenMetadata {
  name: string;
  symbol: string;
  uri?: string;
}

/**
 * Read a Borsh-prefixed string from a Buffer at the given offset.
 * Borsh strings are stored as: 4-byte LE length prefix + UTF-8 bytes.
 * Returns the string and the next offset position.
 */
function readBorshString(data: Buffer, offset: number): { value: string; newOffset: number } {
  const len = data.readUInt32LE(offset);
  const start = offset + 4;
  const end = start + len;
  // Trim any null padding that may exist in on-chain data
  const value = data.slice(start, end).toString('utf8').replace(/\0+$/, '').trim();
  return { value, newOffset: end };
}

/**
 * Fetch token metadata (name, symbol, URI) from the Metaplex Token Metadata
 * program for a given SPL token mint.
 *
 * Returns `null` when:
 * - No metadata account exists for the mint
 * - The metadata account data cannot be parsed
 * - The RPC call fails (logged silently)
 */
export async function fetchTokenMetadata(
  connection: Connection,
  mint: PublicKey,
): Promise<MetaplexTokenMetadata | null> {
  try {
    // Derive the Metadata PDA: ["metadata", TOKEN_METADATA_PROGRAM_ID, mint]
    const [metadataPDA] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('metadata', 'utf8'),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        mint.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID,
    );

    const accountInfo = await connection.getAccountInfo(metadataPDA);
    if (!accountInfo || !accountInfo.data || accountInfo.data.length === 0) {
      return null;
    }

    const data = accountInfo.data;

    // --- Parse the Metaplex Metadata account layout ---
    // struct Metadata {
    //   key: u8,                        // 1 byte
    //   update_authority: Pubkey,       // 32 bytes
    //   mint: Pubkey,                   // 32 bytes
    //   data: Data {                    // variable
    //     name: String,                 // 4-byte LE len + UTF-8
    //     symbol: String,               // 4-byte LE len + UTF-8
    //     uri: String,                  // 4-byte LE len + UTF-8
    //     seller_fee_basis_points: u16, // 2 bytes
    //     creators: Option<Vec<Creator>>,// variable
    //   },
    //   ...
    // }

    let offset = 0;

    // Skip key (u8)
    offset += 1;

    // Skip update_authority (Pubkey = 32 bytes)
    offset += 32;

    // Skip mint (Pubkey = 32 bytes)
    offset += 32;

    // Read name
    const { value: name, newOffset: afterName } = readBorshString(data, offset);
    offset = afterName;

    // Read symbol
    const { value: symbol, newOffset: afterSymbol } = readBorshString(data, offset);
    offset = afterSymbol;

    // Read URI
    const { value: uri } = readBorshString(data, offset);

    return { name, symbol, uri: uri || undefined };
  } catch (_err) {
    // Silently ignore metadata fetch failures — the tool still works
    // without resolving names/symbols.
    return null;
  }
}
