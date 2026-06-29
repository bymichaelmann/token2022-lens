import { PublicKey } from '@solana/web3.js';
import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { TransferHook } from '../types';

/**
 * Decode TransferHook extension data from a mint's TLV buffer.
 *
 * Layout:
 *   - authority (optional): u32 option + Pubkey (32)
 *   - programId (optional): u32 option + Pubkey (32)
 */
export function decodeTransferHook(tlvData: Buffer): TransferHook | null {
  const data = getExtensionData(ExtensionType.TransferHook, tlvData);
  if (!data) return null;

  let offset = 0;

  // authority (optional)
  const authOption = data.readUInt32LE(offset);
  offset += 4;
  const authority = authOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;
  offset += 32;

  // programId (optional)
  const progOption = data.readUInt32LE(offset);
  offset += 4;
  const programId = progOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;

  return { authority, programId };
}
