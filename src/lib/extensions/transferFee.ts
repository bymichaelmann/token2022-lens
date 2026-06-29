import { PublicKey } from '@solana/web3.js';
import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { TransferFeeConfig, TransferFee } from '../types';

/**
 * Decode TransferFeeConfig extension data from a mint's TLV buffer.
 *
 * Layout (binary):
 *   - transferFeeConfigAuthority (optional): u32 option + Pubkey (32)
 *   - withdrawWithheldAuthority   (optional): u32 option + Pubkey (32)
 *   - withheldAmount: u64 (8 bytes LE)
 *   - olderTransferFee:
 *       - epoch: u64
 *       - maximumFee: u64
 *       - transferFeeBasisPoints: u16
 *   - newerTransferFee: (same layout)
 */
export function decodeTransferFeeConfig(tlvData: Buffer): TransferFeeConfig | null {
  const data = getExtensionData(ExtensionType.TransferFeeConfig, tlvData);
  if (!data) return null;

  let offset = 0;

  // transferFeeConfigAuthority (optional)
  const tfaOption = data.readUInt32LE(offset);
  offset += 4;
  const transferFeeConfigAuthority = tfaOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;
  offset += 32;

  // withdrawWithheldAuthority (optional)
  const wwaOption = data.readUInt32LE(offset);
  offset += 4;
  const withdrawWithheldAuthority = wwaOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;
  offset += 32;

  // withheldAmount
  const withheldAmount = data.readBigUInt64LE(offset);
  offset += 8;

  // olderTransferFee
  const olderTransferFee = decodeTransferFee(data, offset);
  offset += 18; // 8 + 8 + 2

  // newerTransferFee (may be absent if data is truncated — e.g. PYUSD)
  const newerTransferFee: TransferFee | null =
    offset + 18 <= data.length
      ? decodeTransferFee(data, offset)
      : null;

  return {
    transferFeeConfigAuthority,
    withdrawWithheldAuthority,
    withheldAmount,
    olderTransferFee,
    newerTransferFee,
  };
}

function decodeTransferFee(data: Buffer, offset: number): TransferFee {
  return {
    epoch: data.readBigUInt64LE(offset),
    maximumFee: data.readBigUInt64LE(offset + 8),
    transferFeeBasisPoints: data.readUInt16LE(offset + 16),
  };
}
