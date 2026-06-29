import { PublicKey } from '@solana/web3.js';
import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { MintCloseAuthority } from '../types';

/**
 * Decode MintCloseAuthority extension data from a mint's TLV buffer.
 *
 * Layout:
 *   - closeAuthority (optional): u32 option + Pubkey (32)
 */
export function decodeMintCloseAuthority(tlvData: Buffer): MintCloseAuthority | null {
  const data = getExtensionData(ExtensionType.MintCloseAuthority, tlvData);
  if (!data) return null;

  const option = data.readUInt32LE(0);
  const closeAuthority = option !== 0
    ? new PublicKey(data.subarray(4, 36)).toBase58()
    : null;

  return { closeAuthority };
}
