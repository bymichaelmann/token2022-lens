import { ExtensionType, getExtensionData, getExtensionTypes } from '@solana/spl-token';
import type { CpiGuardMint, CpiGuardAccount } from '../types';

/**
 * Decode CpiGuard mint extension.
 * For mints, this is a marker extension — presence enables it.
 */
export function decodeCpiGuardMint(tlvData: Buffer): CpiGuardMint | null {
  const types = getExtensionTypes(tlvData);
  const enabled = types.includes(ExtensionType.CpiGuard);
  return enabled ? { enabled: true } : null;
}

/**
 * Decode CpiGuard account extension data.
 *
 * Layout:
 *   - lockCpi: bool (1 byte)
 */
export function decodeCpiGuardAccount(tlvData: Buffer): CpiGuardAccount | null {
  const data = getExtensionData(ExtensionType.CpiGuard, tlvData);
  if (!data) return null;

  return {
    lockCpi: data.readUInt8(0) !== 0,
  };
}
