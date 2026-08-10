import { PublicKey } from '@solana/web3.js';
import { getInterestBearingMintConfigState } from '@solana/spl-token';
import type { InterestBearingConfig } from '../types';

/**
 * Decode InterestBearingConfig extension data from a mint's TLV buffer.
 *
 * Token-2022 stores this extension as a fixed 52-byte POD struct:
 *   - rateAuthority: OptionalNonZeroPubkey (32 flat bytes, all-zero = None)
 *   - initializationTimestamp: i64 (8 bytes LE)
 *   - preUpdateAverageRate: i16 (2 bytes LE)
 *   - lastUpdateTimestamp: i64 (8 bytes LE)
 *   - currentRate: i16 (2 bytes LE)
 *
 * No Borsh-style u32 presence prefix. Decoding is delegated to
 * @solana/spl-token's getInterestBearingMintConfigState.
 */
export function decodeInterestBearingConfig(tlvData: Buffer): InterestBearingConfig | null {
  const state = getInterestBearingMintConfigState({ tlvData } as any);
  if (!state) return null;

  return {
    rateAuthority: state.rateAuthority.equals(PublicKey.default)
      ? null
      : state.rateAuthority.toBase58(),
    initializationTimestamp: state.initializationTimestamp,
    preUpdateAverageRate: state.preUpdateAverageRate,
    lastUpdateTimestamp: state.lastUpdateTimestamp,
    currentRate: state.currentRate,
  };
}
