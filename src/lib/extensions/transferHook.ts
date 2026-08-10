import { getTransferHook } from '@solana/spl-token';
import type { TransferHook } from '../types';

/**
 * Decode TransferHook extension data from a mint's TLV buffer.
 *
 * Token-2022 stores this extension as a fixed 64-byte POD struct:
 *   - authority: OptionalNonZeroPubkey (32 flat bytes)
 *   - programId: OptionalNonZeroPubkey (32 flat bytes)
 *
 * There is NO Borsh-style u32 presence prefix. Decoding is delegated to
 * @solana/spl-token's getTransferHook.
 *
 * Note: programId is returned verbatim (base58). The System Program
 * (11111111111111111111111111111111, i.e. the all-zero key) is a valid
 * on-chain value for a mint with a "no-op" hook and is intentionally NOT
 * collapsed to null (matches the spl-token getter exactly).
 */
export function decodeTransferHook(tlvData: Buffer): TransferHook | null {
  const hook = getTransferHook({ tlvData } as any);
  if (!hook) return null;

  return {
    authority: hook.authority.toBase58(),
    programId: hook.programId.toBase58(),
  };
}
