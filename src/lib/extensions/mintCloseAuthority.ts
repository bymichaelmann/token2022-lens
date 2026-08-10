import { PublicKey } from '@solana/web3.js';
import { getMintCloseAuthority } from '@solana/spl-token';
import type { MintCloseAuthority } from '../types';

/**
 * Decode MintCloseAuthority extension data from a mint's TLV buffer.
 *
 * Token-2022 stores this extension as a 32-byte POD struct:
 *   - closeAuthority: OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *
 * No Borsh-style u32 presence prefix. Decoding is delegated to
 * @solana/spl-token's getMintCloseAuthority.
 */
export function decodeMintCloseAuthority(tlvData: Buffer): MintCloseAuthority | null {
  const closeAuthority = getMintCloseAuthority({ tlvData } as any);
  if (!closeAuthority) return null;

  return {
    closeAuthority: closeAuthority.closeAuthority.equals(PublicKey.default)
      ? null
      : closeAuthority.closeAuthority.toBase58(),
  };
}
