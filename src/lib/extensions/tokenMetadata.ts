import { getExtensionData, ExtensionType } from '@solana/spl-token';
import { unpack } from '@solana/spl-token-metadata';
import type { TokenMetadata } from '../types';

/**
 * Decode the TokenMetadata (extension 19) TLV data from a mint's TLV buffer.
 *
 * TokenMetadata is the only variable-length mint extension. The raw TLV
 * payload is unpacked with @solana/spl-token-metadata's unpack() (Borsh:
 * updateAuthority COption, mint, name, symbol, uri, additionalMetadata).
 *
 * This is a pure local decode — no network/Connection needed.
 */
export function decodeTokenMetadata(tlvData: Buffer): TokenMetadata | null {
  const data = getExtensionData(ExtensionType.TokenMetadata, tlvData);
  if (!data) return null;

  const metadata = unpack(data);

  return {
    updateAuthority: metadata.updateAuthority?.toBase58() ?? null,
    mint: metadata.mint.toBase58(),
    name: metadata.name,
    symbol: metadata.symbol,
    uri: metadata.uri,
    additionalMetadata: metadata.additionalMetadata.map(([k, v]): [string, string] => [k, v]),
  };
}
