import { PublicKey } from '@solana/web3.js';
import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { MetadataPointer } from '../types';

/**
 * Decode MetadataPointer extension data from a mint's TLV buffer.
 *
 * Layout:
 *   - authority (optional): u32 option + Pubkey (32)
 *   - metadataAddress (optional): u32 option + Pubkey (32)
 */
export function decodeMetadataPointer(tlvData: Buffer): MetadataPointer | null {
  const data = getExtensionData(ExtensionType.MetadataPointer, tlvData);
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
  const metadataAddress = addrOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;

  return { authority, metadataAddress };
}
