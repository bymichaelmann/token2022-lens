import { describe, it, expect } from 'vitest';
import { assessRisk } from '../../lib/risk';
import type { DecodedMint } from '../../lib/types';

function makeMint(overrides: Partial<DecodedMint> = {}): DecodedMint {
  return {
    address: 'TestMintAddr1111111111111111111111111111111',
    programId: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
    mintAuthority: null,
    supply: 1000000n,
    decimals: 6,
    isInitialized: true,
    freezeAuthority: null,
    extensions: {
      transferFeeConfig: null,
      transferHook: null,
      permanentDelegate: null,
      confidentialTransferMint: null,
      confidentialTransferFeeConfig: null,
      nonTransferable: null,
      defaultAccountState: null,
      mintCloseAuthority: null,
      metadataPointer: null,
      interestBearingConfig: null,
      groupPointer: null,
      tokenMetadata: null,
      immutableOwner: null,
      memoRequired: null,
      cpiGuard: null,
    },
    ...overrides,
  };
}

describe('assessRisk', () => {
  it('should return low risk for a well-known audited mint (no authorities)', () => {
    const mint = makeMint({
      mintAuthority: null,
      freezeAuthority: null,
    });

    const report = assessRisk(mint);
    expect(report.overallSeverity).toBe('low');
    expect(report.factors).toHaveLength(0);
    expect(report.summary).toContain('Low risk');
  });

  it('should flag HIGH risk when mint authority is enabled', () => {
    const mint = makeMint({
      mintAuthority: 'SomeMintAuth1111111111111111111111111111',
    });

    const report = assessRisk(mint);
    expect(report.overallSeverity).toBe('high');
    expect(report.factors.some((f) => f.name === 'Mint Authority Enabled')).toBe(true);
    expect(report.factors.find((f) => f.name === 'Mint Authority Enabled')!.severity).toBe('high');
  });

  it('should flag MEDIUM risk when freeze authority is enabled', () => {
    const mint = makeMint({
      freezeAuthority: 'SomeFreezeAuth1111111111111111111111111',
    });

    const report = assessRisk(mint);
    expect(report.overallSeverity).toBe('medium');
    expect(report.factors.some((f) => f.name === 'Freeze Authority Enabled')).toBe(true);
  });

  it('should flag CRITICAL risk when permanent delegate is set', () => {
    const mint = makeMint({
      extensions: {
        ...makeMint().extensions,
        permanentDelegate: { delegate: 'PermDelAddr11111111111111111111111111111' },
      },
    });

    const report = assessRisk(mint);
    expect(report.overallSeverity).toBe('critical');
    expect(report.factors.some((f) => f.name === 'Permanent Delegate')).toBe(true);
  });

  it('should flag MEDIUM risk for transfer fees', () => {
    const mint = makeMint({
      extensions: {
        ...makeMint().extensions,
        transferFeeConfig: {
          transferFeeConfigAuthority: null,
          withdrawWithheldAuthority: 'WithdrawAuth11111111111111111111111111111',
          withheldAmount: 1000n,
          olderTransferFee: { epoch: 0n, maximumFee: 100n, transferFeeBasisPoints: 0 },
          newerTransferFee: { epoch: 100n, maximumFee: 200n, transferFeeBasisPoints: 50 },
        },
      },
    });

    const report = assessRisk(mint);
    expect(report.overallSeverity).toBe('medium');
    expect(report.factors.some((f) => f.name === 'Transfer Fee Withdraw Authority')).toBe(true);
    expect(report.factors.some((f) => f.name === 'Transfer Fee Active')).toBe(true);
  });

  it('should flag MEDIUM risk for transfer hook', () => {
    const mint = makeMint({
      extensions: {
        ...makeMint().extensions,
        transferHook: {
          authority: null,
          programId: 'HookProgAddr11111111111111111111111111111',
        },
      },
    });

    const report = assessRisk(mint);
    expect(report.overallSeverity).toBe('medium');
    expect(report.factors.some((f) => f.name === 'Transfer Hook Active')).toBe(true);
  });

  it('should flag MEDIUM risk for mutable interest rate', () => {
    const mint = makeMint({
      extensions: {
        ...makeMint().extensions,
        interestBearingConfig: {
          rateAuthority: 'RateAuth1111111111111111111111111111111',
          initializationTimestamp: 1700000000n,
          preUpdateAverageRate: 500,
          lastUpdateTimestamp: 1700000000n,
          currentRate: 750,
        },
      },
    });

    const report = assessRisk(mint);
    expect(report.factors.some((f) => f.name === 'Mutable Interest Rate')).toBe(true);
  });

  it('should flag MEDIUM risk for confidential transfers', () => {
    const mint = makeMint({
      extensions: {
        ...makeMint().extensions,
        confidentialTransferMint: {
          authority: null,
          autoApproveNewAccounts: true,
          auditorElgamalPubkey: null,
        },
      },
    });

    const report = assessRisk(mint);
    expect(report.factors.some((f) => f.name === 'Confidential Transfers Enabled')).toBe(true);
  });

  it('should flag MEDIUM risk for close authority', () => {
    const mint = makeMint({
      extensions: {
        ...makeMint().extensions,
        mintCloseAuthority: { closeAuthority: 'CloseAuth111111111111111111111111111111' },
      },
    });

    const report = assessRisk(mint);
    expect(report.factors.some((f) => f.name === 'Mint Close Authority')).toBe(true);
  });

  it('should flag LOW for non-transferable tokens', () => {
    const mint = makeMint({
      extensions: {
        ...makeMint().extensions,
        nonTransferable: { enabled: true },
      },
    });

    const report = assessRisk(mint);
    expect(report.factors.some((f) => f.name === 'Non-Transferable Token')).toBe(true);
    // Overall should still be low since non-transferable is low severity
    expect(report.overallSeverity).toBe('low');
  });

  it('should combine multiple risk factors and compute highest severity', () => {
    const mint = makeMint({
      mintAuthority: 'SomeMintAuth1111111111111111111111111111',
      freezeAuthority: 'SomeFreezeAuth1111111111111111111111111',
      extensions: {
        ...makeMint().extensions,
        permanentDelegate: { delegate: 'PermDelAddr11111111111111111111111111111' },
      },
    });

    const report = assessRisk(mint);
    // Permanent delegate is critical → overall should be critical
    expect(report.overallSeverity).toBe('critical');
    expect(report.factors.length).toBeGreaterThanOrEqual(3);
  });

  it('should produce a summary string', () => {
    const mint = makeMint({
      mintAuthority: 'SomeMintAuth1111111111111111111111111111',
    });

    const report = assessRisk(mint);
    expect(report.summary).toBeTruthy();
    expect(typeof report.summary).toBe('string');
    expect(report.summary).toContain('risk');
  });
});
