import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { DefaultAccountState } from '../types';

/**
 * Decode DefaultAccountState extension data from a mint's TLV buffer.
 *
 * Layout:
 *   - accountState: u8 (AccountType enum value)
 */
export function decodeDefaultAccountState(tlvData: Buffer): DefaultAccountState | null {
  const data = getExtensionData(ExtensionType.DefaultAccountState, tlvData);
  if (!data) return null;

  return {
    accountState: data.readUInt8(0),
  };
}
