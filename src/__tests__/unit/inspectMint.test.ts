import { describe, it, expect } from 'vitest';
import { assessRisk } from '../../lib/risk';
import { decodeTransferFeeConfig } from '../../lib/extensions/transferFee';
import type { DecodedMint } from '../../lib/types';

// Load fixture data
import usdcMint from '../../../fixtures/usdc_mint.json';
import fullExtensionsMint from '../../../fixtures/token2022_full_extensions.json';
import nonTransferableMint from '../../../fixtures/token2022_non_transferable.json';

// Helper to convert serialized fixtures back to DecodedMint (bigints as strings)
function asDecodedMint(fixture: any): DecodedMint {
  return {
    ...fixture,
    supply: BigInt(fixture.supply),
    extensions: {
      ...fixture.extensions,
      transferFeeConfig: fixture.extensions.transferFeeConfig
        ? {
            ...fixture.extensions.transferFeeConfig,
            withheldAmount: BigInt(fixture.extensions.transferFeeConfig.withheldAmount),
            olderTransferFee: {
              ...fixture.extensions.transferFeeConfig.olderTransferFee,
              epoch: BigInt(fixture.extensions.transferFeeConfig.olderTransferFee.epoch),
              maximumFee: BigInt(fixture.extensions.transferFeeConfig.olderTransferFee.maximumFee),
            },
            newerTransferFee: {
              ...fixture.extensions.transferFeeConfig.newerTransferFee,
              epoch: BigInt(fixture.extensions.transferFeeConfig.newerTransferFee.epoch),
              maximumFee: BigInt(fixture.extensions.transferFeeConfig.newerTransferFee.maximumFee),
            },
          }
        : null,
      interestBearingConfig: fixture.extensions.interestBearingConfig
        ? {
            ...fixture.extensions.interestBearingConfig,
            initializationTimestamp: BigInt(fixture.extensions.interestBearingConfig.initializationTimestamp),
          }
        : null,
    },
  } as DecodedMint;
}

describe('inspectMint (via risk assessment on fixtures)', () => {
  it('should decode USDC mint (legacy, no extensions)', () => {
    const mint = asDecodedMint(usdcMint);
    expect(mint.address).toBe('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
    expect(mint.programId).toBe('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
    expect(mint.mintAuthority).toBeNull();
    expect(mint.freezeAuthority).toBeNull();
    expect(mint.decimals).toBe(6);
    expect(mint.isInitialized).toBe(true);
    expect(mint.supply).toBe(3528493923671296n);

    // All extensions should be null for legacy token
    const ext = mint.extensions;
    expect(ext.transferFeeConfig).toBeNull();
    expect(ext.transferHook).toBeNull();
    expect(ext.permanentDelegate).toBeNull();
    expect(ext.confidentialTransferMint).toBeNull();
    expect(ext.nonTransferable).toBeNull();
    expect(ext.defaultAccountState).toBeNull();
    expect(ext.mintCloseAuthority).toBeNull();
    expect(ext.metadataPointer).toBeNull();
    expect(ext.interestBearingConfig).toBeNull();
    expect(ext.groupPointer).toBeNull();
    expect(ext.immutableOwner).toBeNull();
    expect(ext.memoRequired).toBeNull();
    expect(ext.cpiGuard).toBeNull();
  });

  it('should decode Token-2022 mint with all extensions', () => {
    const mint = asDecodedMint(fullExtensionsMint);
    expect(mint.address).toBe('FULLextMintAddr1111111111111111111111111111111');
    expect(mint.programId).toBe('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');

    const ext = mint.extensions;

    // Transfer fee config
    expect(ext.transferFeeConfig).not.toBeNull();
    expect(ext.transferFeeConfig!.transferFeeConfigAuthority).toBe('FeeAuthAddr111111111111111111111111111111');
    expect(ext.transferFeeConfig!.withdrawWithheldAuthority).toBe('WithdrawAuth11111111111111111111111111111');
    expect(ext.transferFeeConfig!.withheldAmount).toBe(5000000n);
    expect(ext.transferFeeConfig!.olderTransferFee.transferFeeBasisPoints).toBe(100);
    expect(ext.transferFeeConfig!.newerTransferFee!.transferFeeBasisPoints).toBe(50);

    // Transfer hook
    expect(ext.transferHook).not.toBeNull();
    expect(ext.transferHook!.authority).toBe('HookAuthAddr11111111111111111111111111111');
    expect(ext.transferHook!.programId).toBe('HookProgAddr11111111111111111111111111111');

    // Permanent delegate
    expect(ext.permanentDelegate).not.toBeNull();
    expect(ext.permanentDelegate!.delegate).toBe('PermDelAddr11111111111111111111111111111');

    // Confidential transfers
    expect(ext.confidentialTransferMint).not.toBeNull();
    expect(ext.confidentialTransferMint!.autoApproveNewAccounts).toBe(true);

    // Default account state
    expect(ext.defaultAccountState).not.toBeNull();
    expect(ext.defaultAccountState!.accountState).toBe(1);

    // Close authority
    expect(ext.mintCloseAuthority).not.toBeNull();
    expect(ext.mintCloseAuthority!.closeAuthority).toBe('CloseAuth111111111111111111111111111111');

    // Metadata pointer
    expect(ext.metadataPointer).not.toBeNull();
    expect(ext.metadataPointer!.metadataAddress).toBe('MetaAddr1111111111111111111111111111111');

    // Interest bearing
    expect(ext.interestBearingConfig).not.toBeNull();
    expect(ext.interestBearingConfig!.currentRate).toBe(750);

    // Group pointer
    expect(ext.groupPointer).not.toBeNull();
    expect(ext.groupPointer!.groupAddress).toBe('GrpAddr1111111111111111111111111111111');

    // Marker extensions
    expect(ext.immutableOwner!.enabled).toBe(true);
    expect(ext.memoRequired!.enabled).toBe(true);
    expect(ext.cpiGuard!.enabled).toBe(true);
  });

  it('should decode non-transferable token mint', () => {
    const mint = asDecodedMint(nonTransferableMint);
    expect(mint.extensions.nonTransferable!.enabled).toBe(true);
    expect(mint.extensions.immutableOwner!.enabled).toBe(true);
    expect(mint.extensions.transferFeeConfig).toBeNull();
    expect(mint.extensions.transferHook).toBeNull();
    expect(mint.extensions.permanentDelegate).toBeNull();
    expect(mint.extensions.memoRequired).toBeNull();
  });
});

describe('decodeTransferFeeConfig (TLV binary decoding)', () => {
  /**
   * Build a TLV buffer for TransferFeeConfig.
   *
   * Format (per @solana/spl-token):
   *   2 bytes: TYPE (UInt16LE)
   *   2 bytes: LENGTH (UInt16LE)
   *   N bytes: VALUE (extension data)
   */
  function buildTlvBuffer(extType: number, valueData: Buffer): Buffer {
    const header = Buffer.alloc(4);
    header.writeUInt16LE(extType, 0);
    header.writeUInt16LE(valueData.length, 2);
    return Buffer.concat([header, valueData]);
  }

  /**
   * Build a short TransferFeeConfig extension data buffer (108 bytes)
   * that has only ONE TransferFee (like PYUSD on mainnet).
   *
   * Layout:
   *   [0..3]   u32 option    — transferFeeConfigAuthority present flag (0 = null)
   *   [4..35]  Pubkey (32B)  — ignored when option=0
   *   [36..39] u32 option    — withdrawWithheldAuthority present flag (0 = null)
   *   [40..71] Pubkey (32B)  — ignored when option=0
   *   [72..79] u64 LE        — withheldAmount
   *   [80..97] TransferFee   — olderTransferFee (8+8+2 = 18 bytes)
   *   [98..107] remaining    — only 10 bytes, not enough for another TransferFee
   */
  function buildShortTransferFeeConfigData(): Buffer {
    const buf = Buffer.alloc(108);
    let off = 0;

    // transferFeeConfigAuthority: option = 0 (null) + 32 bytes padding
    buf.writeUInt32LE(0, off);
    off += 36;

    // withdrawWithheldAuthority: option = 0 (null) + 32 bytes padding
    buf.writeUInt32LE(0, off);
    off += 36;

    // withheldAmount = 1_000_000n
    buf.writeBigUInt64LE(1_000_000n, off);
    off += 8;

    // olderTransferFee: epoch=0n, maxFee=100_000_000n, basisPoints=100
    buf.writeBigUInt64LE(0n, off);           // epoch
    buf.writeBigUInt64LE(100_000_000n, off + 8); // maximumFee
    buf.writeUInt16LE(100, off + 16);         // transferFeeBasisPoints
    off += 18;

    // Remaining 10 bytes are left as zeros — not enough for newerTransferFee
    return buf;
  }

  it('should return newerTransferFee=null when data is short (PYUSD-style, 108 bytes)', () => {
    const valueData = buildShortTransferFeeConfigData();
    const tlv = buildTlvBuffer(1 /* TransferFeeConfig */, valueData);

    const result = decodeTransferFeeConfig(tlv);

    expect(result).not.toBeNull();
    expect(result!.transferFeeConfigAuthority).toBeNull();
    expect(result!.withdrawWithheldAuthority).toBeNull();
    expect(result!.withheldAmount).toBe(1_000_000n);
    expect(result!.olderTransferFee.epoch).toBe(0n);
    expect(result!.olderTransferFee.maximumFee).toBe(100_000_000n);
    expect(result!.olderTransferFee.transferFeeBasisPoints).toBe(100);
    // newerTransferFee should be null — not enough bytes
    expect(result!.newerTransferFee).toBeNull();
  });

  it('should return both fees when data is full (116+ bytes)', () => {
    // Build a full TransferFeeConfig extension data buffer (116 bytes)
    const buf = Buffer.alloc(116);
    let off = 0;

    // transferFeeConfigAuthority: option = 0 (null)
    buf.writeUInt32LE(0, off);
    off += 36;

    // withdrawWithheldAuthority: option = 0 (null)
    buf.writeUInt32LE(0, off);
    off += 36;

    // withheldAmount = 2_000_000n
    buf.writeBigUInt64LE(2_000_000n, off);
    off += 8;

    // olderTransferFee: epoch=0n, maxFee=50_000_000n, basisPoints=50
    buf.writeBigUInt64LE(0n, off);
    buf.writeBigUInt64LE(50_000_000n, off + 8);
    buf.writeUInt16LE(50, off + 16);
    off += 18;

    // newerTransferFee: epoch=1n, maxFee=25_000_000n, basisPoints=25
    buf.writeBigUInt64LE(1n, off);
    buf.writeBigUInt64LE(25_000_000n, off + 8);
    buf.writeUInt16LE(25, off + 16);

    const tlv = buildTlvBuffer(1 /* TransferFeeConfig */, buf);

    const result = decodeTransferFeeConfig(tlv);

    expect(result).not.toBeNull();
    expect(result!.transferFeeConfigAuthority).toBeNull();
    expect(result!.withdrawWithheldAuthority).toBeNull();
    expect(result!.withheldAmount).toBe(2_000_000n);
    // olderTransferFee
    expect(result!.olderTransferFee.epoch).toBe(0n);
    expect(result!.olderTransferFee.maximumFee).toBe(50_000_000n);
    expect(result!.olderTransferFee.transferFeeBasisPoints).toBe(50);
    // newerTransferFee is present
    expect(result!.newerTransferFee).not.toBeNull();
    expect(result!.newerTransferFee!.epoch).toBe(1n);
    expect(result!.newerTransferFee!.maximumFee).toBe(25_000_000n);
    expect(result!.newerTransferFee!.transferFeeBasisPoints).toBe(25);
  });
});
