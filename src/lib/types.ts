import { PublicKey } from '@solana/web3.js';

// ─── Base Decoded Types ─────────────────────────────────────────

export interface DecodedMint {
  address: string;
  programId: string;
  mintAuthority: string | null;
  supply: bigint;
  decimals: number;
  isInitialized: boolean;
  freezeAuthority: string | null;
  extensions: MintExtensions;
}

export interface DecodedAccount {
  address: string;
  programId: string;
  mint: string;
  owner: string;
  amount: bigint;
  delegate: string | null;
  delegatedAmount: bigint;
  isInitialized: boolean;
  isFrozen: boolean;
  isNative: boolean;
  closeAuthority: string | null;
  extensions: AccountExtensions;
}

// ─── Mint Extensions ────────────────────────────────────────────

export interface MintExtensions {
  transferFeeConfig: TransferFeeConfig | null;
  transferHook: TransferHook | null;
  permanentDelegate: PermanentDelegate | null;
  confidentialTransferMint: ConfidentialTransferMint | null;
  confidentialTransferFeeConfig: ConfidentialTransferFeeConfig | null;
  nonTransferable: NonTransferable | null;
  defaultAccountState: DefaultAccountState | null;
  mintCloseAuthority: MintCloseAuthority | null;
  metadataPointer: MetadataPointer | null;
  interestBearingConfig: InterestBearingConfig | null;
  groupPointer: GroupPointer | null;
  tokenMetadata: TokenMetadata | null;
  immutableOwner: ImmutableOwner | null;
  memoRequired: MemoRequired | null;
  cpiGuard: CpiGuardMint | null;
}

export interface TransferFeeConfig {
  transferFeeConfigAuthority: string | null;
  withdrawWithheldAuthority: string | null;
  withheldAmount: bigint;
  olderTransferFee: TransferFee;
  newerTransferFee: TransferFee;
}

export interface TransferFee {
  epoch: bigint;
  maximumFee: bigint;
  transferFeeBasisPoints: number;
}

export interface TransferHook {
  authority: string | null;
  programId: string | null;
}

export interface PermanentDelegate {
  delegate: string | null;
}

export interface ConfidentialTransferMint {
  authority: string | null;
  autoApproveNewAccounts: boolean;
  auditorElgamalPubkey: string | null;
}

export interface NonTransferable {
  /** Marker extension — no data, just presence */
  enabled: boolean;
}

export interface DefaultAccountState {
  accountState: number;
}

export interface MintCloseAuthority {
  closeAuthority: string | null;
}

export interface MetadataPointer {
  authority: string | null;
  metadataAddress: string | null;
}

export interface InterestBearingConfig {
  rateAuthority: string | null;
  initializationTimestamp: bigint;
  preUpdateAverageRate: number;
  lastUpdateTimestamp: bigint;
  currentRate: number;
}

export interface GroupPointer {
  authority: string | null;
  groupAddress: string | null;
}

export interface ConfidentialTransferFeeConfig {
  /** OptionalNonZeroPubkey — zero bytes mean None */
  authority: string | null;
  /** 32-byte ElGamal public key of the withdraw-withheld authority (base58-encoded bytes) */
  withdrawWithheldAuthorityElgamalPubkey: string | null;
  /** Whether harvested fees are credited to the mint instead of a withdraw account */
  harvestToMintEnabled: boolean;
  /** 64-byte ElGamal ciphertext of the withheld amount (base64) */
  withheldAmount: string;
}

export interface TokenMetadata {
  updateAuthority: string | null;
  mint: string;
  name: string;
  symbol: string;
  uri: string;
  additionalMetadata: Array<[string, string]>;
}

export interface ImmutableOwner {
  /** Marker extension — no data, just presence */
  enabled: boolean;
}

export interface MemoRequired {
  /** Marker extension — no data, just presence */
  enabled: boolean;
}

export interface CpiGuardMint {
  /** Marker extension — no data, just presence */
  enabled: boolean;
}

// ─── Account Extensions ─────────────────────────────────────────

export interface AccountExtensions {
  immutableOwner: ImmutableOwner | null;
  memoRequired: MemoRequired | null;
  cpiGuard: CpiGuardAccount | null;
  transferFeeAmount: TransferFeeAmount | null;
  confidentialTransferAccount: ConfidentialTransferAccount | null;
  nonTransferableAccount: NonTransferableAccount | null;
}

export interface TransferFeeAmount {
  withheldAmount: bigint;
}

export interface ConfidentialTransferAccount {
  approved: boolean;
  elgamalPubkey: string | null;
  pendingBalanceLow: bigint;
  pendingBalanceHigh: bigint;
  availableBalance: bigint;
  decryptableAvailableBalance: string;
  allowConfidentialCredits: boolean;
  allowNonConfidentialCredits: boolean;
  pendingBalanceCreditCounter: bigint;
  maximumPendingBalanceCreditCounter: bigint;
  expectedPendingBalanceCreditCounter: bigint;
  actualPendingBalanceCreditCounter: bigint;
}

export interface NonTransferableAccount {
  /** Marker extension — no data, just presence */
  enabled: boolean;
}

export interface CpiGuardAccount {
  lockCpi: boolean;
}

// ─── Risk Assessment ────────────────────────────────────────────

export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface RiskFactor {
  name: string;
  severity: RiskSeverity;
  description: string;
}

export interface RiskReport {
  mintAddress: string;
  overallSeverity: RiskSeverity;
  factors: RiskFactor[];
  summary: string;
}

// ─── Wallet Scan ────────────────────────────────────────────────

export interface WalletAsset {
  mint: string;
  account: string;
  amount: bigint;
  decimals: number;
  symbol: string | null;
  name: string | null;
  extensions: AccountExtensions;
}

export interface WalletScanResult {
  ownerAddress: string;
  totalAssets: number;
  assets: WalletAsset[];
}
