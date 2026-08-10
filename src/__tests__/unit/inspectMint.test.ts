import { describe, it, expect } from 'vitest';
import { Connection, PublicKey } from '@solana/web3.js';
import {
  unpackMint,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  getExtensionTypes,
  getTransferFeeConfig,
  getTransferHook,
  getPermanentDelegate,
  getMintCloseAuthority,
  getMetadataPointerState,
  getInterestBearingMintConfigState,
  getGroupPointerState,
  getExtensionData,
  ExtensionType,
} from '@solana/spl-token';
import { unpack } from '@solana/spl-token-metadata';

import { inspectMint } from '../../lib/inspectMint';
import { decodeTransferFeeConfig } from '../../lib/extensions/transferFee';
import { decodeTransferHook } from '../../lib/extensions/transferHook';
import { decodePermanentDelegate } from '../../lib/extensions/permanentDelegate';
import { decodeConfidentialTransferMint } from '../../lib/extensions/confidentialTransfer';
import { decodeConfidentialTransferFeeConfig } from '../../lib/extensions/confidentialTransferFeeConfig';
import { decodeMintCloseAuthority } from '../../lib/extensions/mintCloseAuthority';
import { decodeMetadataPointer } from '../../lib/extensions/metadataPointer';
import { decodeInterestBearingConfig } from '../../lib/extensions/interestBearing';
import { decodeGroupPointer } from '../../lib/extensions/groupPointer';
import { decodeTokenMetadata } from '../../lib/extensions/tokenMetadata';

// ─── Raw mainnet fixtures (account.data[0] as base64) ─────────────────────

import pyusdFixture from '../../../fixtures/pyusd_mint.json';
import usdcFixture from '../../../fixtures/usdc_mint.json';
import usdtFixture from '../../../fixtures/usdt_mint.json';

interface RawMintFixture {
  address: string;
  owner: string;
  data: string;
}

function accountInfoFor(fixture: RawMintFixture) {
  return {
    data: Buffer.from(fixture.data, 'base64'),
    executable: false,
    lamports: 0,
    owner: new PublicKey(fixture.owner),
  };
}

/** Hermetic stand-in for a Connection backed by a raw fixture. */
function fakeConnection(fixture: RawMintFixture): Connection {
  return {
    getAccountInfo: async () => accountInfoFor(fixture),
  } as unknown as Connection;
}

const AUTHORITY = '2apBGMsS6ti9RyF5TwQTDswXBWskiJP2LD4cUEDqYJjk';

describe('PYUSD (real Token-2022 mint, raw mainnet bytes)', () => {
  const fixture = pyusdFixture as RawMintFixture;
  const accountInfo = accountInfoFor(fixture);
  const mint = unpackMint(new PublicKey(fixture.address), accountInfo, TOKEN_2022_PROGRAM_ID);

  it('is a Token-2022 account with the expected extension set', () => {
    expect(fixture.owner).toBe(TOKEN_2022_PROGRAM_ID.toBase58());
    expect(accountInfo.data.length).toBe(866);
    const types = getExtensionTypes(mint.tlvData);
    // 1 TransferFeeConfig, 3 MintCloseAuthority, 4 ConfidentialTransferMint,
    // 12 PermanentDelegate, 14 TransferHook, 16 ConfidentialTransferFeeConfig,
    // 18 MetadataPointer, 19 TokenMetadata
    expect(types).toEqual([3, 12, 1, 4, 16, 14, 18, 19]);
  });

  it('base layout matches @solana/spl-token unpackMint ground truth', async () => {
    const decoded = await inspectMint(fakeConnection(fixture), fixture.address);
    expect(decoded).not.toBeNull();
    expect(decoded!.address).toBe(fixture.address);
    expect(decoded!.programId).toBe(TOKEN_2022_PROGRAM_ID.toBase58());
    expect(decoded!.mintAuthority).toBe(mint.mintAuthority?.toBase58() ?? null);
    expect(decoded!.supply).toBe(mint.supply);
    expect(decoded!.decimals).toBe(mint.decimals);
    expect(decoded!.isInitialized).toBe(mint.isInitialized);
    expect(decoded!.freezeAuthority).toBe(mint.freezeAuthority?.toBase58() ?? null);
    expect(decoded!.decimals).toBe(6);
  });

  it('transferFeeConfig matches spl-token getter and audit ground truth', () => {
    const decoded = decodeTransferFeeConfig(mint.tlvData);
    const gt = getTransferFeeConfig(mint);
    expect(decoded).not.toBeNull();
    expect(gt).not.toBeNull();

    // Every field == spl-token getter
    expect(decoded!.transferFeeConfigAuthority).toBe(gt!.transferFeeConfigAuthority.toBase58());
    expect(decoded!.withdrawWithheldAuthority).toBe(gt!.withdrawWithheldAuthority.toBase58());
    expect(decoded!.withheldAmount).toBe(gt!.withheldAmount);
    expect(decoded!.olderTransferFee.epoch).toBe(gt!.olderTransferFee.epoch);
    expect(decoded!.olderTransferFee.maximumFee).toBe(gt!.olderTransferFee.maximumFee);
    expect(decoded!.olderTransferFee.transferFeeBasisPoints).toBe(gt!.olderTransferFee.transferFeeBasisPoints);
    expect(decoded!.newerTransferFee.epoch).toBe(gt!.newerTransferFee.epoch);
    expect(decoded!.newerTransferFee.maximumFee).toBe(gt!.newerTransferFee.maximumFee);
    expect(decoded!.newerTransferFee.transferFeeBasisPoints).toBe(gt!.newerTransferFee.transferFeeBasisPoints);

    // Audit ground truth — both fees present, never null
    expect(decoded!.transferFeeConfigAuthority).toBe(AUTHORITY);
    expect(decoded!.withdrawWithheldAuthority).toBe(AUTHORITY);
    expect(decoded!.withheldAmount).toBe(0n);
    expect(decoded!.olderTransferFee).toEqual({ epoch: 605n, maximumFee: 0n, transferFeeBasisPoints: 0 });
    expect(decoded!.newerTransferFee).toEqual({ epoch: 605n, maximumFee: 0n, transferFeeBasisPoints: 0 });
  });

  it('transferHook matches spl-token getter and audit ground truth', () => {
    const decoded = decodeTransferHook(mint.tlvData);
    const gt = getTransferHook(mint);
    expect(decoded).not.toBeNull();
    expect(gt).not.toBeNull();

    expect(decoded!.authority).toBe(gt!.authority.toBase58());
    expect(decoded!.programId).toBe(gt!.programId.toBase58());
    expect(decoded!.authority).toBe(AUTHORITY);
    // System Program — real on-chain value, kept verbatim
    expect(decoded!.programId).toBe('11111111111111111111111111111111');
  });

  it('permanentDelegate matches spl-token getter and audit ground truth', () => {
    const decoded = decodePermanentDelegate(mint.tlvData);
    const gt = getPermanentDelegate(mint);
    expect(decoded).not.toBeNull();
    expect(gt).not.toBeNull();
    expect(decoded!.delegate).toBe(gt!.delegate.toBase58());
    expect(decoded!.delegate).toBe(AUTHORITY);
  });

  it('mintCloseAuthority matches spl-token getter and audit ground truth', () => {
    const decoded = decodeMintCloseAuthority(mint.tlvData);
    const gt = getMintCloseAuthority(mint);
    expect(decoded).not.toBeNull();
    expect(gt).not.toBeNull();
    expect(decoded!.closeAuthority).toBe(gt!.closeAuthority.toBase58());
    expect(decoded!.closeAuthority).toBe(AUTHORITY);
  });

  it('metadataPointer matches spl-token getter and audit ground truth', () => {
    const decoded = decodeMetadataPointer(mint.tlvData);
    const gt = getMetadataPointerState(mint);
    expect(decoded).not.toBeNull();
    expect(gt).not.toBeNull();
    expect(decoded!.authority).toBe(gt!.authority!.toBase58());
    expect(decoded!.metadataAddress).toBe(gt!.metadataAddress!.toBase58());
    expect(decoded!.authority).toBe(AUTHORITY);
    expect(decoded!.metadataAddress).toBe(fixture.address);
  });

  it('interestBearing and groupPointer are null (PYUSD has neither)', () => {
    expect(getInterestBearingMintConfigState(mint)).toBeNull();
    expect(getGroupPointerState(mint)).toBeNull();
    expect(decodeInterestBearingConfig(mint.tlvData)).toBeNull();
    expect(decodeGroupPointer(mint.tlvData)).toBeNull();
  });

  it('confidentialTransferMint decodes with the flat POD layout', () => {
    const decoded = decodeConfidentialTransferMint(mint.tlvData);
    expect(decoded).not.toBeNull();
    expect(decoded!.authority).toBe(AUTHORITY);
    expect(decoded!.autoApproveNewAccounts).toBe(false);
    // all-zero OptionalNonZeroPubkey => null (NOT a phantom u32 prefix)
    expect(decoded!.auditorElgamalPubkey).toBeNull();
  });

  it('confidentialTransferFeeConfig decodes with the real 129-byte POD layout', () => {
    const decoded = decodeConfidentialTransferFeeConfig(mint.tlvData);
    expect(decoded).not.toBeNull();
    expect(decoded!.authority).toBe(AUTHORITY);
    expect(decoded!.harvestToMintEnabled).toBe(true);
    // withheld_amount is a 64-byte ElGamal ciphertext (all zeros here)
    expect(decoded!.withheldAmount).toBe(Buffer.alloc(64).toString('base64'));
    expect(decoded!.withdrawWithheldAuthorityElgamalPubkey).not.toBeNull();
  });

  it('tokenMetadata matches @solana/spl-token-metadata unpack ground truth', () => {
    const decoded = decodeTokenMetadata(mint.tlvData);
    expect(decoded).not.toBeNull();

    // Ground truth via the same decoder spl-token uses internally
    const raw = getExtensionData(ExtensionType.TokenMetadata, mint.tlvData);
    const meta = unpack(raw!);
    expect(decoded!.updateAuthority).toBe(meta.updateAuthority?.toBase58() ?? null);
    expect(decoded!.mint).toBe(meta.mint.toBase58());
    expect(decoded!.name).toBe(meta.name);
    expect(decoded!.symbol).toBe(meta.symbol);
    expect(decoded!.uri).toBe(meta.uri);
    expect(decoded!.additionalMetadata).toEqual(meta.additionalMetadata.map(([k, v]) => [k, v]));

    // Audit ground truth
    expect(decoded!.name).toBe('PayPal USD');
    expect(decoded!.symbol).toBe('PYUSD');
    expect(decoded!.uri).toBe('https://token-metadata.paxos.com/pyusd_metadata/prod/solana/pyusd_metadata.json');
  });

  it('inspectMint wires every extension for PYUSD', async () => {
    const decoded = await inspectMint(fakeConnection(fixture), fixture.address);
    const ext = decoded!.extensions;
    expect(ext.transferFeeConfig!.newerTransferFee.transferFeeBasisPoints).toBe(0);
    expect(ext.transferHook!.programId).toBe('11111111111111111111111111111111');
    expect(ext.permanentDelegate!.delegate).toBe(AUTHORITY);
    expect(ext.mintCloseAuthority!.closeAuthority).toBe(AUTHORITY);
    expect(ext.metadataPointer!.metadataAddress).toBe(fixture.address);
    expect(ext.confidentialTransferMint!.auditorElgamalPubkey).toBeNull();
    expect(ext.confidentialTransferFeeConfig!.authority).toBe(AUTHORITY);
    expect(ext.tokenMetadata!.symbol).toBe('PYUSD');
    expect(ext.interestBearingConfig).toBeNull();
    expect(ext.groupPointer).toBeNull();
    expect(ext.immutableOwner).toBeNull();
    expect(ext.nonTransferable).toBeNull();
    expect(ext.defaultAccountState).toBeNull();
    expect(ext.memoRequired).toBeNull();
    expect(ext.cpiGuard).toBeNull();
  });
});

describe('legacy SPL mints (raw mainnet bytes, no extensions)', () => {
  it('USDC: base layout matches unpackMint, every extension null', async () => {
    const fixture = usdcFixture as RawMintFixture;
    const accountInfo = accountInfoFor(fixture);
    const mint = unpackMint(new PublicKey(fixture.address), accountInfo, TOKEN_PROGRAM_ID);

    expect(accountInfo.data.length).toBe(82);
    expect(fixture.owner).toBe(TOKEN_PROGRAM_ID.toBase58());
    expect(mint.tlvData.length).toBe(0);

    const decoded = await inspectMint(fakeConnection(fixture), fixture.address);
    expect(decoded).not.toBeNull();
    expect(decoded!.programId).toBe(TOKEN_PROGRAM_ID.toBase58());
    expect(decoded!.mintAuthority).toBe(mint.mintAuthority?.toBase58() ?? null);
    expect(decoded!.freezeAuthority).toBe(mint.freezeAuthority?.toBase58() ?? null);
    expect(decoded!.supply).toBe(mint.supply);
    expect(decoded!.decimals).toBe(6);

    for (const value of Object.values(decoded!.extensions)) {
      expect(value).toBeNull();
    }
  });

  it('USDT: base layout matches unpackMint, every extension null', async () => {
    const fixture = usdtFixture as RawMintFixture;
    const accountInfo = accountInfoFor(fixture);
    const mint = unpackMint(new PublicKey(fixture.address), accountInfo, TOKEN_PROGRAM_ID);

    expect(accountInfo.data.length).toBe(82);
    expect(fixture.owner).toBe(TOKEN_PROGRAM_ID.toBase58());
    expect(mint.tlvData.length).toBe(0);

    const decoded = await inspectMint(fakeConnection(fixture), fixture.address);
    expect(decoded).not.toBeNull();
    expect(decoded!.programId).toBe(TOKEN_PROGRAM_ID.toBase58());
    expect(decoded!.mintAuthority).toBe(mint.mintAuthority?.toBase58() ?? null);
    expect(decoded!.freezeAuthority).toBe(mint.freezeAuthority?.toBase58() ?? null);
    expect(decoded!.supply).toBe(mint.supply);
    expect(decoded!.decimals).toBe(6);

    for (const value of Object.values(decoded!.extensions)) {
      expect(value).toBeNull();
    }
  });
});

describe('POD layout unit tests (flat 32-byte OptionalNonZeroPubkey, NO u32 prefix)', () => {
  const AUTHORITY_BYTES = new PublicKey(AUTHORITY).toBuffer();

  function wrapTlv(extType: number, valueData: Buffer): Buffer {
    const header = Buffer.alloc(4);
    header.writeUInt16LE(extType, 0);
    header.writeUInt16LE(valueData.length, 2);
    return Buffer.concat([header, valueData]);
  }

  function fee(epoch: bigint, maximumFee: bigint, bps: number): Buffer {
    const buf = Buffer.alloc(18);
    buf.writeBigUInt64LE(epoch, 0);
    buf.writeBigUInt64LE(maximumFee, 8);
    buf.writeUInt16LE(bps, 16);
    return buf;
  }

  it('TransferFeeConfig: flat pubkeys, zero = None, both fees present', () => {
    // Fixed 108 bytes: 32 + 32 + 8 + 18 + 18
    const valueData = Buffer.concat([
      AUTHORITY_BYTES, // transferFeeConfigAuthority present
      Buffer.alloc(32), // withdrawWithheldAuthority = None (all-zero)
      (() => { const b = Buffer.alloc(8); b.writeBigUInt64LE(1_000_000n, 0); return b; })(), // withheldAmount
      fee(0n, 100n, 10), // olderTransferFee
      fee(1n, 200n, 20), // newerTransferFee
    ]);
    expect(valueData.length).toBe(108);

    const result = decodeTransferFeeConfig(wrapTlv(1, valueData));
    expect(result).not.toBeNull();
    expect(result!.transferFeeConfigAuthority).toBe(AUTHORITY);
    expect(result!.withdrawWithheldAuthority).toBeNull();
    expect(result!.withheldAmount).toBe(1_000_000n);
    expect(result!.olderTransferFee).toEqual({ epoch: 0n, maximumFee: 100n, transferFeeBasisPoints: 10 });
    // Both fees are always decoded — never null
    expect(result!.newerTransferFee).toEqual({ epoch: 1n, maximumFee: 200n, transferFeeBasisPoints: 20 });
  });

  it('TransferFeeConfig: None case — all-zero authorities decode as null', () => {
    const valueData = Buffer.concat([
      Buffer.alloc(32), // authority = None
      Buffer.alloc(32), // withdraw authority = None
      (() => { const b = Buffer.alloc(8); b.writeBigUInt64LE(0n, 0); return b; })(),
      fee(0n, 0n, 0),
      fee(0n, 0n, 0),
    ]);

    const result = decodeTransferFeeConfig(wrapTlv(1, valueData));
    expect(result).not.toBeNull();
    expect(result!.transferFeeConfigAuthority).toBeNull();
    expect(result!.withdrawWithheldAuthority).toBeNull();
    expect(result!.newerTransferFee.transferFeeBasisPoints).toBe(0);
  });

  it('no phantom u32 prefix: a flat 32-byte pubkey decodes to the right address', () => {
    // If a decoder still expected a u32 option prefix, the first 4 pubkey
    // bytes would be swallowed and the address would be garbage.
    const valueData = Buffer.concat([
      AUTHORITY_BYTES,
      Buffer.alloc(32),
      (() => { const b = Buffer.alloc(8); b.writeBigUInt64LE(0n, 0); return b; })(),
      fee(0n, 0n, 0),
      fee(0n, 0n, 0),
    ]);
    const result = decodeTransferFeeConfig(wrapTlv(1, valueData));
    expect(result!.transferFeeConfigAuthority).toBe(AUTHORITY);
  });

  it('interestBearingConfig decodes the present branch (52-byte POD layout)', () => {
    // Fixed 52 bytes: 32 (rateAuthority) + 8 (i64) + 2 (i16) + 8 (i64) + 2 (i16)
    const valueData = Buffer.concat([
      AUTHORITY_BYTES, // rateAuthority present
      (() => { const b = Buffer.alloc(8); b.writeBigInt64LE(1699999999n, 0); return b; })(), // initializationTimestamp
      (() => { const b = Buffer.alloc(2); b.writeInt16LE(1250, 0); return b; })(), // preUpdateAverageRate
      (() => { const b = Buffer.alloc(8); b.writeBigInt64LE(1700000100n, 0); return b; })(), // lastUpdateTimestamp
      (() => { const b = Buffer.alloc(2); b.writeInt16LE(1234, 0); return b; })(), // currentRate
    ]);
    expect(valueData.length).toBe(52);

    const tlv = wrapTlv(ExtensionType.InterestBearingConfig, valueData);
    const result = decodeInterestBearingConfig(tlv);
    const gt = getInterestBearingMintConfigState({ tlvData: tlv } as any);
    expect(result).not.toBeNull();
    expect(gt).not.toBeNull();

    // Every field == spl-token getter
    expect(result!.rateAuthority).toBe(gt!.rateAuthority!.toBase58());
    expect(result!.initializationTimestamp).toBe(gt!.initializationTimestamp);
    expect(result!.preUpdateAverageRate).toBe(gt!.preUpdateAverageRate);
    expect(result!.lastUpdateTimestamp).toBe(gt!.lastUpdateTimestamp);
    expect(result!.currentRate).toBe(gt!.currentRate);

    // Audit ground truth
    expect(result!.rateAuthority).toBe(AUTHORITY);
    // NOTE: installed @solana/buffer-layout ns64 decodes i64 timestamps as JS
    // numbers, not bigints (despite the .d.ts bigint declaration), so assert
    // the concrete number values here.
    expect(result!.initializationTimestamp).toBe(1699999999);
    expect(result!.preUpdateAverageRate).toBe(1250);
    expect(result!.lastUpdateTimestamp).toBe(1700000100);
    expect(result!.currentRate).toBe(1234);
  });

  it('groupPointer decodes the present branch (64-byte POD layout)', () => {
    // Fixed 64 bytes: 32 (authority) + 32 (groupAddress), both present
    const valueData = Buffer.concat([
      AUTHORITY_BYTES, // authority present
      new PublicKey('2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo').toBuffer(), // groupAddress present
    ]);
    expect(valueData.length).toBe(64);

    const tlv = wrapTlv(ExtensionType.GroupPointer, valueData);
    const result = decodeGroupPointer(tlv);
    const gt = getGroupPointerState({ tlvData: tlv } as any);
    expect(result).not.toBeNull();
    expect(gt).not.toBeNull();

    // Every field == spl-token getter
    expect(result!.authority).toBe(gt!.authority!.toBase58());
    expect(result!.groupAddress).toBe(gt!.groupAddress!.toBase58());

    // Audit ground truth
    expect(result!.authority).toBe(AUTHORITY);
    expect(result!.groupAddress).toBe('2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo');
  });
});
