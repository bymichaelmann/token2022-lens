import { ExtensionType, getExtensionTypes } from '@solana/spl-token';
import type { NonTransferable, NonTransferableAccount } from '../types';

/**
 * Decode NonTransferable mint extension.
 * This is a marker extension — its presence alone enables the feature.
 */
export function decodeNonTransferable(tlvData: Buffer): NonTransferable | null {
  const types = getExtensionTypes(tlvData);
  const enabled = types.includes(ExtensionType.NonTransferable);
  return enabled ? { enabled: true } : null;
}

/**
 * Decode NonTransferable account extension (marker extension).
 */
export function decodeNonTransferableAccount(tlvData: Buffer): NonTransferableAccount | null {
  const types = getExtensionTypes(tlvData);
  const enabled = types.includes(ExtensionType.NonTransferableAccount);
  return enabled ? { enabled: true } : null;
}
