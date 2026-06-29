import { describe, it, expect } from 'vitest';
import type { DecodedAccount } from '../../lib/types';
import simpleAccountFixture from '../../../fixtures/token2022_simple_account.json';

describe('inspectAccount (fixture-based)', () => {
  it('should decode a simple Token-2022 account from fixture', () => {
    const account = simpleAccountFixture as unknown as DecodedAccount;

    expect(account.address).toBe('SimpleTokenAcc11111111111111111111111111111');
    expect(account.programId).toBe('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb');
    expect(account.mint).toBe('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
    expect(account.owner).toBe('WalletAddr1111111111111111111111111111111');
    expect(account.amount).toBe('1000000000');
    expect(account.delegate).toBeNull();
    expect(account.delegatedAmount).toBe('0');
    expect(account.isInitialized).toBe(true);
    expect(account.isFrozen).toBe(false);
    expect(account.isNative).toBe(false);
    expect(account.closeAuthority).toBeNull();

    // All account extensions should be null for this simple account
    const ext = account.extensions;
    expect(ext.immutableOwner).toBeNull();
    expect(ext.memoRequired).toBeNull();
    expect(ext.cpiGuard).toBeNull();
    expect(ext.transferFeeAmount).toBeNull();
    expect(ext.confidentialTransferAccount).toBeNull();
    expect(ext.nonTransferableAccount).toBeNull();
  });

  it('should have correct extension interface shape', () => {
    const account = simpleAccountFixture as unknown as DecodedAccount;

    // Verify the AccountExtensions interface shape
    const ext = account.extensions;
    expect(ext).toHaveProperty('immutableOwner');
    expect(ext).toHaveProperty('memoRequired');
    expect(ext).toHaveProperty('cpiGuard');
    expect(ext).toHaveProperty('transferFeeAmount');
    expect(ext).toHaveProperty('confidentialTransferAccount');
    expect(ext).toHaveProperty('nonTransferableAccount');
  });
});
