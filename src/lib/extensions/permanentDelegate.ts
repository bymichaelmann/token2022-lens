import { PublicKey } from '@solana/web3.js';
import { getPermanentDelegate } from '@solana/spl-token';
import type { PermanentDelegate } from '../types';

/**
 * Decode PermanentDelegate extension data from a mint's TLV buffer.
 *
 * Token-2022 stores this extension as a 32-byte POD struct:
 *   - delegate: OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *
 * No Borsh-style u32 presence prefix. Decoding is delegated to
 * @solana/spl-token's getPermanentDelegate.
 */
export function decodePermanentDelegate(tlvData: Buffer): PermanentDelegate | null {
  const delegate = getPermanentDelegate({ tlvData } as any);
  if (!delegate) return null;

  return {
    delegate: delegate.delegate.equals(PublicKey.default) ? null : delegate.delegate.toBase58(),
  };
}
