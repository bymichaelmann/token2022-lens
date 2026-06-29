import { PublicKey } from '@solana/web3.js';
import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { PermanentDelegate } from '../types';

/**
 * Decode PermanentDelegate extension data from a mint's TLV buffer.
 *
 * Layout:
 *   - delegate (optional): u32 option + Pubkey (32)
 */
export function decodePermanentDelegate(tlvData: Buffer): PermanentDelegate | null {
  const data = getExtensionData(ExtensionType.PermanentDelegate, tlvData);
  if (!data) return null;

  const option = data.readUInt32LE(0);
  const delegate = option !== 0
    ? new PublicKey(data.subarray(4, 36)).toBase58()
    : null;

  return { delegate };
}
