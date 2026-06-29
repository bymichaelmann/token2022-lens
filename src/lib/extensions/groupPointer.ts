import { PublicKey } from '@solana/web3.js';
import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { GroupPointer } from '../types';

/**
 * Decode GroupPointer extension data from a mint's TLV buffer.
 *
 * Layout:
 *   - authority (optional): u32 option + Pubkey (32)
 *   - groupAddress (optional): u32 option + Pubkey (32)
 */
export function decodeGroupPointer(tlvData: Buffer): GroupPointer | null {
  const data = getExtensionData(ExtensionType.GroupPointer, tlvData);
  if (!data) return null;

  let offset = 0;

  const authOption = data.readUInt32LE(offset);
  offset += 4;
  const authority = authOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;
  offset += 32;

  const addrOption = data.readUInt32LE(offset);
  offset += 4;
  const groupAddress = addrOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;

  return { authority, groupAddress };
}
