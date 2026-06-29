import { PublicKey } from '@solana/web3.js';
import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { InterestBearingConfig } from '../types';

/**
 * Decode InterestBearingConfig extension data from a mint's TLV buffer.
 *
 * Layout:
 *   - rateAuthority (optional): u32 option + Pubkey (32)
 *   - initializationTimestamp: i64 (8 bytes, little-endian)
 *   - preUpdateAverageRate: i16 (2 bytes, LE)
 *   - currentRate: i16 (2 bytes, LE)
 */
export function decodeInterestBearingConfig(tlvData: Buffer): InterestBearingConfig | null {
  const data = getExtensionData(ExtensionType.InterestBearingConfig, tlvData);
  if (!data) return null;

  let offset = 0;

  const rateOption = data.readUInt32LE(offset);
  offset += 4;
  const rateAuthority = rateOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;
  offset += 32;

  const initializationTimestamp = data.readBigInt64LE(offset);
  offset += 8;
  const preUpdateAverageRate = data.readInt16LE(offset);
  offset += 2;
  const currentRate = data.readInt16LE(offset);

  return {
    rateAuthority,
    initializationTimestamp,
    preUpdateAverageRate,
    currentRate,
  };
}
