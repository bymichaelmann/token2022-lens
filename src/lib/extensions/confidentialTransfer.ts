import { PublicKey } from '@solana/web3.js';
import { ExtensionType, getExtensionData } from '@solana/spl-token';
import type { ConfidentialTransferMint, ConfidentialTransferAccount } from '../types';

/**
 * Decode ConfidentialTransferMint extension data from a mint's TLV buffer.
 *
 * Layout:
 *   - authority (optional): u32 option + Pubkey (32)
 *   - autoApproveNewAccounts: bool (1 byte)
 *   - auditorElgamalPubkey (optional): u32 option + Pubkey (32)
 */
export function decodeConfidentialTransferMint(tlvData: Buffer): ConfidentialTransferMint | null {
  const data = getExtensionData(ExtensionType.ConfidentialTransferMint, tlvData);
  if (!data) return null;

  let offset = 0;

  // authority (optional)
  const authOption = data.readUInt32LE(offset);
  offset += 4;
  const authority = authOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;
  offset += 32;

  // autoApproveNewAccounts
  const autoApproveNewAccounts = data.readUInt8(offset) !== 0;
  offset += 1;

  // auditorElgamalPubkey (optional)
  const audOption = data.readUInt32LE(offset);
  offset += 4;
  const auditorElgamalPubkey = audOption !== 0
    ? new PublicKey(data.subarray(offset, offset + 32)).toBase58()
    : null;

  return {
    authority,
    autoApproveNewAccounts,
    auditorElgamalPubkey,
  };
}

/**
 * Decode ConfidentialTransferAccount extension data from an account's TLV buffer.
 *
 * Layout:
 *   - approved: bool (1 byte)
 *   - elgamalPubkey: Pubkey (32 bytes) — stored even when empty (zeroed)
 *   - pendingBalanceLow: u64 (8)
 *   - pendingBalanceHigh: u64 (8)
 *   - availableBalance: u64 (8)
 *   - decryptableAvailableBalance: [u8; 36] (36 bytes)
 *   - allowConfidentialCredits: bool (1)
 *   - allowNonConfidentialCredits: bool (1)
 *   - pendingBalanceCreditCounter: u64 (8)
 *   - maximumPendingBalanceCreditCounter: u64 (8)
 *   - expectedPendingBalanceCreditCounter: u64 (8)
 *   - actualPendingBalanceCreditCounter: u64 (8)
 */
export function decodeConfidentialTransferAccount(tlvData: Buffer): ConfidentialTransferAccount | null {
  const data = getExtensionData(ExtensionType.ConfidentialTransferAccount, tlvData);
  if (!data) return null;

  let offset = 0;

  const approved = data.readUInt8(offset) !== 0;
  offset += 1;

  const pubkeyBytes = data.subarray(offset, offset + 32);
  const elgamalPubkey = pubkeyBytes.some(b => b !== 0)
    ? new PublicKey(pubkeyBytes).toBase58()
    : null;
  offset += 32;

  const pendingBalanceLow = data.readBigUInt64LE(offset);
  offset += 8;
  const pendingBalanceHigh = data.readBigUInt64LE(offset);
  offset += 8;
  const availableBalance = data.readBigUInt64LE(offset);
  offset += 8;

  // decryptableAvailableBalance is 36 bytes
  const decryptableAvailableBalance = data.subarray(offset, offset + 36)
    .toString('utf8')
    .replace(/\0+$/, '');
  offset += 36;

  const allowConfidentialCredits = data.readUInt8(offset) !== 0;
  offset += 1;
  const allowNonConfidentialCredits = data.readUInt8(offset) !== 0;
  offset += 1;

  const pendingBalanceCreditCounter = data.readBigUInt64LE(offset);
  offset += 8;
  const maximumPendingBalanceCreditCounter = data.readBigUInt64LE(offset);
  offset += 8;
  const expectedPendingBalanceCreditCounter = data.readBigUInt64LE(offset);
  offset += 8;
  const actualPendingBalanceCreditCounter = data.readBigUInt64LE(offset);

  return {
    approved,
    elgamalPubkey,
    pendingBalanceLow,
    pendingBalanceHigh,
    availableBalance,
    decryptableAvailableBalance,
    allowConfidentialCredits,
    allowNonConfidentialCredits,
    pendingBalanceCreditCounter,
    maximumPendingBalanceCreditCounter,
    expectedPendingBalanceCreditCounter,
    actualPendingBalanceCreditCounter,
  };
}
