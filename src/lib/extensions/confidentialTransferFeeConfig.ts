import { PublicKey } from '@solana/web3.js';
import { getExtensionData, ExtensionType } from '@solana/spl-token';
import type { ConfidentialTransferFeeConfig } from '../types';

/**
 * Extension type 16 (ConfidentialTransferFeeConfig). It is NOT present in
 * @solana/spl-token 0.4.x's ExtensionType enum ("not implemented yet"), but
 * getExtensionData accepts the numeric type directly.
 */
const CONFIDENTIAL_TRANSFER_FEE_CONFIG_TYPE = 16 as unknown as ExtensionType;
/** POD struct size on-chain (see layout below). */
const CONFIDENTIAL_TRANSFER_FEE_CONFIG_SIZE = 129;

/**
 * Decode ConfidentialTransferFeeConfig extension data from a mint's TLV buffer.
 *
 * On-chain POD layout (fixed 129 bytes, from the deployed Token-2022 program):
 *   - authority: OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *   - withdrawWithheldAuthorityElgamalPubkey: PodElGamalPubkey (32 bytes)
 *   - harvestToMintEnabled: bool (1 byte)
 *   - withheldAmount: PodElGamalCiphertext (64 bytes — encrypted amount)
 *
 * NOTE: there is NO Borsh-style u32 presence prefix, and withheldAmount is an
 * ElGamal ciphertext, NOT a plain u64.
 */
export function decodeConfidentialTransferFeeConfig(
  tlvData: Buffer,
): ConfidentialTransferFeeConfig | null {
  const data = getExtensionData(CONFIDENTIAL_TRANSFER_FEE_CONFIG_TYPE, tlvData);
  if (!data || data.length < CONFIDENTIAL_TRANSFER_FEE_CONFIG_SIZE) return null;

  let offset = 0;

  const authorityBytes = data.subarray(offset, offset + 32);
  const authority = authorityBytes.some((b) => b !== 0)
    ? new PublicKey(authorityBytes).toBase58()
    : null;
  offset += 32;

  const pubkeyBytes = data.subarray(offset, offset + 32);
  const withdrawWithheldAuthorityElgamalPubkey = pubkeyBytes.some((b) => b !== 0)
    ? new PublicKey(pubkeyBytes).toBase58()
    : null;
  offset += 32;

  const harvestToMintEnabled = data.readUInt8(offset) !== 0;
  offset += 1;

  const withheldAmount = data.subarray(offset, offset + 64).toString('base64');

  return {
    authority,
    withdrawWithheldAuthorityElgamalPubkey,
    harvestToMintEnabled,
    withheldAmount,
  };
}
