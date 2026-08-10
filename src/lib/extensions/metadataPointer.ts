import { getMetadataPointerState } from '@solana/spl-token';
import type { MetadataPointer } from '../types';

/**
 * Decode MetadataPointer extension data from a mint's TLV buffer.
 *
 * Token-2022 stores this extension as a fixed 64-byte POD struct:
 *   - authority: OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *   - metadataAddress: OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *
 * No Borsh-style u32 presence prefix. Decoding is delegated to
 * @solana/spl-token's getMetadataPointerState, which already maps
 * zero keys to null.
 */
export function decodeMetadataPointer(tlvData: Buffer): MetadataPointer | null {
  const state = getMetadataPointerState({ tlvData } as any);
  if (!state) return null;

  return {
    authority: state.authority ? state.authority.toBase58() : null,
    metadataAddress: state.metadataAddress ? state.metadataAddress.toBase58() : null,
  };
}
