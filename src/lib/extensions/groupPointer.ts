import { getGroupPointerState } from '@solana/spl-token';
import type { GroupPointer } from '../types';

/**
 * Decode GroupPointer extension data from a mint's TLV buffer.
 *
 * Token-2022 stores this extension as a fixed 64-byte POD struct:
 *   - authority: OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *   - groupAddress: OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *
 * No Borsh-style u32 presence prefix. Decoding is delegated to
 * @solana/spl-token's getGroupPointerState, which already maps
 * zero keys to null.
 */
export function decodeGroupPointer(tlvData: Buffer): GroupPointer | null {
  const state = getGroupPointerState({ tlvData } as any);
  if (!state) return null;

  return {
    authority: state.authority ? state.authority.toBase58() : null,
    groupAddress: state.groupAddress ? state.groupAddress.toBase58() : null,
  };
}
