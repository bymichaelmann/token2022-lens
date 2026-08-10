// ─── Core API ─────────────────────────────────────────────────────
export { inspectMint } from './inspectMint';
export { inspectAccount } from './inspectAccount';
export { scanWallet } from './scanWallet';
export { assessRisk } from './risk';

// ─── Types ────────────────────────────────────────────────────────
export type {
  DecodedMint,
  DecodedAccount,
  MintExtensions,
  AccountExtensions,
  TransferFeeConfig,
  TransferFee,
  TransferHook,
  PermanentDelegate,
  ConfidentialTransferMint,
  ConfidentialTransferFeeConfig,
  ConfidentialTransferAccount,
  NonTransferable,
  DefaultAccountState,
  MintCloseAuthority,
  MetadataPointer,
  InterestBearingConfig,
  GroupPointer,
  TokenMetadata,
  ImmutableOwner,
  MemoRequired,
  CpiGuardMint,
  CpiGuardAccount,
  TransferFeeAmount,
  NonTransferableAccount,
  WalletAsset,
  WalletScanResult,
  RiskReport,
  RiskFactor,
  RiskSeverity,
} from './types';

// ─── Extension Decoders (for advanced use) ───────────────────────
export { decodeTransferFeeConfig } from './extensions/transferFee';
export { decodeTransferHook } from './extensions/transferHook';
export { decodePermanentDelegate } from './extensions/permanentDelegate';
export { decodeConfidentialTransferMint, decodeConfidentialTransferAccount } from './extensions/confidentialTransfer';
export { decodeConfidentialTransferFeeConfig } from './extensions/confidentialTransferFeeConfig';
export { decodeTokenMetadata } from './extensions/tokenMetadata';
export { decodeNonTransferable, decodeNonTransferableAccount } from './extensions/nonTransferable';
export { decodeDefaultAccountState } from './extensions/defaultAccountState';
export { decodeMintCloseAuthority } from './extensions/mintCloseAuthority';
export { decodeMetadataPointer } from './extensions/metadataPointer';
export { decodeInterestBearingConfig } from './extensions/interestBearing';
export { decodeGroupPointer } from './extensions/groupPointer';
export { decodeImmutableOwner } from './extensions/immutableOwner';
export { decodeMemoRequired } from './extensions/memoRequired';
export { decodeCpiGuardMint, decodeCpiGuardAccount } from './extensions/cpiGuard';
export { decodeTransferFeeAmount } from './extensions/transferFeeAmount';

// ─── Utils ────────────────────────────────────────────────────────
export { createConnection, safeFetch } from '../utils/connection';
export { fetchTokenMetadata } from '../utils/metadata';
export type { MetaplexTokenMetadata } from '../utils/metadata';
