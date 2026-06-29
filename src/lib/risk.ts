import type { DecodedMint, RiskReport, RiskFactor, RiskSeverity } from './types';

/**
 * Assess risk for a decoded Token-2022 mint.
 *
 * Rules:
 * - Mint authority still enabled → HIGH (supply can be inflated)
 * - Freeze authority still enabled → MEDIUM (accounts can be frozen)
 * - Non-transferable token → LOW (no secondary market risk, but intentional)
 * - Transfer fee with withdraw authority → MEDIUM (fees can be swept)
 * - Transfer hook active → MEDIUM (custom program can intercept transfers)
 * - Permanent delegate → CRITICAL (delegate can burn/transfer any amount)
 * - Interest-bearing config with mutable rate → MEDIUM (rate can change)
 * - Confidential transfers enabled → MEDIUM (privacy, harder to track)
 * - Close authority present → MEDIUM (mint can be closed/destroyed)
 * - Metadata pointer set to non-zero → LOW (informational)
 * - Group pointer present → LOW (informational, for NFT collections)
 * - Immutable owner → WARNING (legacy, but indicates certain design)
 */
export function assessRisk(mint: DecodedMint): RiskReport {
  const factors: RiskFactor[] = [];

  // 1. Mint authority
  if (mint.mintAuthority) {
    factors.push({
      name: 'Mint Authority Enabled',
      severity: 'high',
      description: `The mint authority (${mint.mintAuthority}) can create new tokens, inflating the supply at any time.`,
    });
  }

  // 2. Freeze authority
  if (mint.freezeAuthority) {
    factors.push({
      name: 'Freeze Authority Enabled',
      severity: 'medium',
      description: `The freeze authority (${mint.freezeAuthority}) can freeze token accounts, preventing transfers.`,
    });
  }

  const ext = mint.extensions;

  // 3. Non-transferable
  if (ext.nonTransferable?.enabled) {
    factors.push({
      name: 'Non-Transferable Token',
      severity: 'low',
      description: 'This token cannot be transferred between accounts — it is soul-bound or non-transferable by design.',
    });
  }

  // 4. Transfer fee with withdraw authority
  if (ext.transferFeeConfig) {
    if (ext.transferFeeConfig.withdrawWithheldAuthority) {
      factors.push({
        name: 'Transfer Fee Withdraw Authority',
        severity: 'medium',
        description: `The withdraw withheld authority (${ext.transferFeeConfig.withdrawWithheldAuthority}) can sweep accumulated transfer fees.`,
      });
    }
    // Check newer fee basis points (may be null for truncated data, e.g. PYUSD)
    const newerFee = ext.transferFeeConfig.newerTransferFee;
    if (newerFee && newerFee.transferFeeBasisPoints > 0) {
      const feePercent = (newerFee.transferFeeBasisPoints / 100).toFixed(2);
      factors.push({
        name: 'Transfer Fee Active',
        severity: 'medium',
        description: `A transfer fee of ${feePercent}% (${newerFee.transferFeeBasisPoints} bps, max ${newerFee.maximumFee}) is applied to all transfers.`,
      });
    }
    // Fallback: also check olderTransferFee if newerFee is null
    if (!newerFee && ext.transferFeeConfig.olderTransferFee.transferFeeBasisPoints > 0) {
      const feePercent = (ext.transferFeeConfig.olderTransferFee.transferFeeBasisPoints / 100).toFixed(2);
      factors.push({
        name: 'Transfer Fee Active',
        severity: 'medium',
        description: `An older transfer fee of ${feePercent}% (${ext.transferFeeConfig.olderTransferFee.transferFeeBasisPoints} bps, max ${ext.transferFeeConfig.olderTransferFee.maximumFee}) is applied to all transfers.`,
      });
    }
  }

  // 5. Transfer hook
  if (ext.transferHook?.programId) {
    factors.push({
      name: 'Transfer Hook Active',
      severity: 'medium',
      description: `A custom transfer hook program (${ext.transferHook.programId}) can intercept and modify transfer behavior.`,
    });
  }

  // 6. Permanent delegate
  if (ext.permanentDelegate?.delegate) {
    factors.push({
      name: 'Permanent Delegate',
      severity: 'critical',
      description: `A permanent delegate (${ext.permanentDelegate.delegate}) can transfer or burn any amount of tokens at any time. This authority is irrevocable.`,
    });
  }

  // 7. Interest-bearing config
  if (ext.interestBearingConfig) {
    if (ext.interestBearingConfig.rateAuthority) {
      factors.push({
        name: 'Mutable Interest Rate',
        severity: 'medium',
        description: `The interest rate authority (${ext.interestBearingConfig.rateAuthority}) can change the token\'s interest rate. Current rate: ${ext.interestBearingConfig.currentRate}.`,
      });
    }
  }

  // 8. Confidential transfers
  if (ext.confidentialTransferMint) {
    factors.push({
      name: 'Confidential Transfers Enabled',
      severity: 'medium',
      description: 'This mint supports confidential (encrypted) transfers, making balance tracking and auditing more complex.',
    });
  }

  // 9. Close authority
  if (ext.mintCloseAuthority?.closeAuthority) {
    factors.push({
      name: 'Mint Close Authority',
      severity: 'medium',
      description: `The close authority (${ext.mintCloseAuthority.closeAuthority}) can close this mint, destroying all remaining supply.`,
    });
  }

  // 10. Metadata pointer
  if (ext.metadataPointer) {
    if (ext.metadataPointer.metadataAddress) {
      factors.push({
        name: 'Metadata Pointer Set',
        severity: 'low',
        description: 'This mint uses an on-chain metadata pointer for token metadata.',
      });
    }
  }

  // 11. Group pointer
  if (ext.groupPointer?.groupAddress) {
    factors.push({
      name: 'Group Pointer Set',
      severity: 'low',
      description: 'This mint is part of a token group/collection (e.g., NFTs or SPL-22 collection).',
    });
  }

  // 12. Immutable owner
  if (ext.immutableOwner?.enabled) {
    factors.push({
      name: 'Immutable Owner Extension',
      severity: 'low',
      description: 'Token accounts for this mint have the ImmutableOwner extension, preventing delegate changes after first transfer.',
    });
  }

  // Compute overall severity
  const overallSeverity = computeOverallSeverity(factors);
  const summary = buildSummary(overallSeverity, factors);

  return {
    mintAddress: mint.address,
    overallSeverity,
    factors,
    summary,
  };
}

function computeOverallSeverity(factors: RiskFactor[]): RiskSeverity {
  const severityOrder: RiskSeverity[] = ['low', 'medium', 'high', 'critical'];

  let maxLevel: RiskSeverity = 'low';
  for (const f of factors) {
    const fIdx = severityOrder.indexOf(f.severity);
    const maxIdx = severityOrder.indexOf(maxLevel);
    if (fIdx > maxIdx) {
      maxLevel = f.severity;
    }
  }
  return maxLevel;
}

function buildSummary(severity: RiskSeverity, factors: RiskFactor[]): string {
  const criticalCount = factors.filter((f) => f.severity === 'critical').length;
  const highCount = factors.filter((f) => f.severity === 'high').length;
  const mediumCount = factors.filter((f) => f.severity === 'medium').length;

  const parts: string[] = [];
  if (criticalCount > 0) parts.push(`${criticalCount} critical`);
  if (highCount > 0) parts.push(`${highCount} high`);
  if (mediumCount > 0) parts.push(`${mediumCount} medium`);

  const riskWord =
    severity === 'low'
      ? 'Low risk'
      : severity === 'medium'
        ? 'Moderate risk'
        : severity === 'high'
          ? 'High risk'
          : 'Critical risk';

  if (parts.length === 0) {
    return `${riskWord} — no risk factors detected.`;
  }
  return `${riskWord} — ${parts.join(', ')} risk factor(s) detected.`;
}
