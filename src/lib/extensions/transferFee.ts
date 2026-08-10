import { PublicKey } from '@solana/web3.js';
import { getTransferFeeConfig } from '@solana/spl-token';
import type { TransferFeeConfig } from '../types';

/**
 * Decode TransferFeeConfig extension data from a mint's TLV buffer.
 *
 * Token-2022 stores this extension as a fixed 108-byte POD struct:
 *   - transferFeeConfigAuthority: OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *   - withdrawWithheldAuthority:  OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *   - withheldAmount: u64 (8 bytes LE)
 *   - olderTransferFee: epoch u64 + maximumFee u64 + transferFeeBasisPoints u16 (18 bytes)
 *   - newerTransferFee: same layout (18 bytes)
 *
 * NOTE: there is NO Borsh-style u32 presence prefix. The layout is delegated to
 * @solana/spl-token's getTransferFeeConfig, which decodes the POD layout
 * correctly (both fees are always present — the old "truncated data" theory
 * for PYUSD was a misdiagnosis caused by the phantom u32 prefix).
 */
export function decodeTransferFeeConfig(tlvData: Buffer): TransferFeeConfig | null {
  const config = getTransferFeeConfig({ tlvData } as any);
  if (!config) return null;

  const optionalPubkey = (pk: PublicKey): string | null =>
    pk.equals(PublicKey.default) ? null : pk.toBase58();

  return {
    transferFeeConfigAuthority: optionalPubkey(config.transferFeeConfigAuthority),
    withdrawWithheldAuthority: optionalPubkey(config.withdrawWithheldAuthority),
    withheldAmount: config.withheldAmount,
    olderTransferFee: config.olderTransferFee,
    newerTransferFee: config.newerTransferFee,
  };
}
