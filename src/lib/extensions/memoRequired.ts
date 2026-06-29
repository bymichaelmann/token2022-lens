import { ExtensionType, getExtensionTypes } from '@solana/spl-token';
import type { MemoRequired } from '../types';

/**
 * Decode MemoRequired (MemoTransfer) extension.
 * This is a marker extension on mints — its presence enables memo requirement.
 * Note: @solana/spl-token refers to this as MemoTransfer (type 8).
 */
export function decodeMemoRequired(tlvData: Buffer): MemoRequired | null {
  const types = getExtensionTypes(tlvData);
  const enabled = types.includes(ExtensionType.MemoTransfer);
  return enabled ? { enabled: true } : null;
}
