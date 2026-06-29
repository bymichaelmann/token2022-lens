import { Connection, PublicKey } from '@solana/web3.js';
import { unpackAccount, TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import type { DecodedAccount, AccountExtensions } from './types';
import { decodeImmutableOwner } from './extensions/immutableOwner';
import { decodeMemoRequired } from './extensions/memoRequired';
import { decodeCpiGuardAccount } from './extensions/cpiGuard';
import { decodeTransferFeeAmount } from './extensions/transferFeeAmount';
import { decodeConfidentialTransferAccount } from './extensions/confidentialTransfer';
import { decodeNonTransferableAccount } from './extensions/nonTransferable';

/**
 * Fetch and decode a Token-2022 (or legacy SPL Token) token account.
 *
 * Automatically detects whether the account is a Token-2022 or legacy
 * Token program account by checking the account owner.
 *
 * Returns a fully typed DecodedAccount with all extensions decoded,
 * or null if the account does not exist.
 */
export async function inspectAccount(
  connection: Connection,
  address: string,
): Promise<DecodedAccount | null> {
  const accountPubkey = new PublicKey(address);
  const accountInfo = await connection.getAccountInfo(accountPubkey);

  if (!accountInfo) return null;

  const programId = accountInfo.owner.toBase58();

  const isToken2022 = programId === TOKEN_2022_PROGRAM_ID.toBase58();
  const isLegacyToken = programId === TOKEN_PROGRAM_ID.toBase58();

  if (!isToken2022 && !isLegacyToken) {
    throw new Error(
      `Account ${address} is not owned by a recognized token program. Owner: ${programId}`,
    );
  }

  const programPubkey = isToken2022 ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID;

  const rawAccount = unpackAccount(accountPubkey, accountInfo, programPubkey);

  const extensions: AccountExtensions = {
    immutableOwner: isToken2022 ? decodeImmutableOwner(rawAccount.tlvData) : null,
    memoRequired: isToken2022 ? decodeMemoRequired(rawAccount.tlvData) : null,
    cpiGuard: isToken2022 ? decodeCpiGuardAccount(rawAccount.tlvData) : null,
    transferFeeAmount: isToken2022 ? decodeTransferFeeAmount(rawAccount.tlvData) : null,
    confidentialTransferAccount: isToken2022 ? decodeConfidentialTransferAccount(rawAccount.tlvData) : null,
    nonTransferableAccount: isToken2022 ? decodeNonTransferableAccount(rawAccount.tlvData) : null,
  };

  return {
    address,
    programId,
    mint: rawAccount.mint.toBase58(),
    owner: rawAccount.owner.toBase58(),
    amount: rawAccount.amount,
    delegate: rawAccount.delegate?.toBase58() ?? null,
    delegatedAmount: rawAccount.delegatedAmount,
    isInitialized: rawAccount.isInitialized,
    isFrozen: rawAccount.isFrozen,
    isNative: rawAccount.isNative,
    closeAuthority: rawAccount.closeAuthority?.toBase58() ?? null,
    extensions,
  };
}
