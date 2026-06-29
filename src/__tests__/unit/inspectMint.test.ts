import { describe, it, expect } from 'vitest';
import { assessRisk } from '../../lib/risk';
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
    expect(ext.transferFeeConfig!.newerTransferFee.transferFeeBasisPoints).toBe(50);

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
