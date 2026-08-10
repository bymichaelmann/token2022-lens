import { Connection, PublicKey } from '@solana/web3.js';
import { unpackMint, TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import type { DecodedMint, MintExtensions } from './types';
import { decodeTransferFeeConfig } from './extensions/transferFee';
import { decodeTransferHook } from './extensions/transferHook';
import { decodePermanentDelegate } from './extensions/permanentDelegate';
import { decodeConfidentialTransferMint } from './extensions/confidentialTransfer';
import { decodeNonTransferable } from './extensions/nonTransferable';
import { decodeDefaultAccountState } from './extensions/defaultAccountState';
import { decodeMintCloseAuthority } from './extensions/mintCloseAuthority';
import { decodeMetadataPointer } from './extensions/metadataPointer';
import { decodeInterestBearingConfig } from './extensions/interestBearing';
import { decodeGroupPointer } from './extensions/groupPointer';
import { decodeConfidentialTransferFeeConfig } from './extensions/confidentialTransferFeeConfig';
import { decodeTokenMetadata } from './extensions/tokenMetadata';
import { decodeImmutableOwner } from './extensions/immutableOwner';
import { decodeMemoRequired } from './extensions/memoRequired';
import { decodeCpiGuardMint } from './extensions/cpiGuard';

/**
 * Fetch and decode a Token-2022 (or legacy SPL Token) mint account.
 *
 * Automatically detects whether the mint is a Token-2022 or legacy
 * Token program mint by checking the account owner.
 *
 * Returns a fully typed DecodedMint with all extensions decoded,
 * or null if the mint does not exist.
 */
export async function inspectMint(
  connection: Connection,
  mintAddress: string,
): Promise<DecodedMint | null> {
  const mintPubkey = new PublicKey(mintAddress);
  const accountInfo = await connection.getAccountInfo(mintPubkey);

  if (!accountInfo) return null;

  const programId = accountInfo.owner.toBase58();

  // Determine which program this belongs to
  const isToken2022 = programId === TOKEN_2022_PROGRAM_ID.toBase58();
  const isLegacyToken = programId === TOKEN_PROGRAM_ID.toBase58();

  if (!isToken2022 && !isLegacyToken) {
    throw new Error(
      `Account ${mintAddress} is not owned by a recognized token program. Owner: ${programId}`,
    );
  }

  const programPubkey = isToken2022 ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID;

  // Use @solana/spl-token's unpackMint to parse the base layout
  const rawMint = unpackMint(mintPubkey, accountInfo, programPubkey);

  const extensions: MintExtensions = {
    transferFeeConfig: isToken2022 ? decodeTransferFeeConfig(rawMint.tlvData) : null,
    transferHook: isToken2022 ? decodeTransferHook(rawMint.tlvData) : null,
    permanentDelegate: isToken2022 ? decodePermanentDelegate(rawMint.tlvData) : null,
    confidentialTransferMint: isToken2022 ? decodeConfidentialTransferMint(rawMint.tlvData) : null,
    confidentialTransferFeeConfig: isToken2022 ? decodeConfidentialTransferFeeConfig(rawMint.tlvData) : null,
    nonTransferable: isToken2022 ? decodeNonTransferable(rawMint.tlvData) : null,
    defaultAccountState: isToken2022 ? decodeDefaultAccountState(rawMint.tlvData) : null,
    mintCloseAuthority: isToken2022 ? decodeMintCloseAuthority(rawMint.tlvData) : null,
    metadataPointer: isToken2022 ? decodeMetadataPointer(rawMint.tlvData) : null,
    interestBearingConfig: isToken2022 ? decodeInterestBearingConfig(rawMint.tlvData) : null,
    groupPointer: isToken2022 ? decodeGroupPointer(rawMint.tlvData) : null,
    tokenMetadata: isToken2022 ? decodeTokenMetadata(rawMint.tlvData) : null,
    immutableOwner: isToken2022 ? decodeImmutableOwner(rawMint.tlvData) : null,
    memoRequired: isToken2022 ? decodeMemoRequired(rawMint.tlvData) : null,
    cpiGuard: isToken2022 ? decodeCpiGuardMint(rawMint.tlvData) : null,
  };

  return {
    address: mintAddress,
    programId,
    mintAuthority: rawMint.mintAuthority?.toBase58() ?? null,
    supply: rawMint.supply,
    decimals: rawMint.decimals,
    isInitialized: rawMint.isInitialized,
    freezeAuthority: rawMint.freezeAuthority?.toBase58() ?? null,
    extensions,
  };
}
