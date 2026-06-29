import { ExtensionType, getExtensionTypes } from '@solana/spl-token';
import type { ImmutableOwner } from '../types';

/**
 * Decode ImmutableOwner extension.
 * This is a marker extension — its presence alone enables the feature.
 * Applies to both mints and accounts.
 */
export function decodeImmutableOwner(tlvData: Buffer): ImmutableOwner | null {
  const types = getExtensionTypes(tlvData);
  const enabled = types.includes(ExtensionType.ImmutableOwner);
  return enabled ? { enabled: true } : null;
}
