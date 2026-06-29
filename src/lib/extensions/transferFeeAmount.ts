import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { TransferFeeAmount } from '../types';

/**
 * Decode TransferFeeAmount extension data from an account's TLV buffer.
 *
 * Layout:
 *   - withheldAmount: u64 (8 bytes LE)
 */
export function decodeTransferFeeAmount(tlvData: Buffer): TransferFeeAmount | null {
  const data = getExtensionData(ExtensionType.TransferFeeAmount, tlvData);
  if (!data) return null;

  return {
    withheldAmount: data.readBigUInt64LE(0),
  };
}
