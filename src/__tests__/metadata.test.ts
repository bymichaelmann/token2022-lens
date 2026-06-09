import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// --- hoisted mock helpers ---

const { mockGetAccountInfo, mockFindProgramAddressSync } = vi.hoisted(() => ({
  mockGetAccountInfo: vi.fn(),
  mockFindProgramAddressSync: vi.fn(),
}));

// --- mock @solana/web3.js ---

vi.mock('@solana/web3.js', () => {
  const MockPublicKey = class {
    _address: string;
    constructor(address: string) {
      if (typeof address !== 'string' || !address || address.length < 32) {
        throw new Error(`Invalid public key input: ${address}`);
      }
      this._address = address;
    }
    toBase58() {
      return this._address;
    }
    toBuffer() {
      return Buffer.from(this._address);
    }
    static findProgramAddressSync(seeds: Buffer[], programId: any) {
      return mockFindProgramAddressSync(seeds, programId);
    }
  };
  return {
    Connection: vi.fn().mockImplementation(() => ({
      getAccountInfo: mockGetAccountInfo,
    })),
    PublicKey: MockPublicKey,
  };
});

function buildMetadataBuf(name: string, symbol: string, uri: string): Buffer {
  const nameLen = Buffer.alloc(4);
  nameLen.writeUInt32LE(name.length);
  const symbolLen = Buffer.alloc(4);
  symbolLen.writeUInt32LE(symbol.length);
  const uriLen = Buffer.alloc(4);
  uriLen.writeUInt32LE(uri.length);
  return Buffer.concat([
    Buffer.alloc(65),
    nameLen,
    Buffer.from(name, 'utf8'),
    symbolLen,
    Buffer.from(symbol, 'utf8'),
    uriLen,
    Buffer.from(uri, 'utf8'),
  ]);
}

describe('fetchTokenMetadata', () => {
  const mintStr = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
  const pdaStr = 'PDA'.padEnd(44, 'A');

  function mockPda() {
    mockFindProgramAddressSync.mockReturnValue([
      { toBase58: () => pdaStr, toBuffer: () => Buffer.from(pdaStr) },
      254,
    ]);
  }

  function makeMint() {
    return { toBase58: () => mintStr, toBuffer: () => Buffer.from(mintStr) } as any;
  }

  beforeEach(() => {
    mockGetAccountInfo.mockReset();
    mockFindProgramAddressSync.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should derive PDA with correct seeds', async () => {
    const { fetchTokenMetadata } = await import('../utils/metadata');

    mockGetAccountInfo.mockResolvedValue(null);

    // Use an object with getAccountInfo pointing to our mock
    const connection = { getAccountInfo: mockGetAccountInfo } as any;
    await fetchTokenMetadata(connection, makeMint());

    expect(mockFindProgramAddressSync).toHaveBeenCalled();
    const seeds = mockFindProgramAddressSync.mock.calls[0][0];
    expect(seeds).toHaveLength(3);
    expect(seeds[0].toString()).toBe('metadata');
  });

  it('should parse valid metadata account data (name, symbol, uri)', async () => {
    const { fetchTokenMetadata } = await import('../utils/metadata');

    mockPda();
    mockGetAccountInfo.mockResolvedValue({
      data: buildMetadataBuf('USD Coin', 'USDC', 'https://example.com/usdc.json'),
    });

    const connection = { getAccountInfo: mockGetAccountInfo } as any;
    const result = await fetchTokenMetadata(connection, makeMint());

    expect(result).toEqual({
      name: 'USD Coin',
      symbol: 'USDC',
      uri: 'https://example.com/usdc.json',
    });
  });

  it('should return null when account info is null', async () => {
    const { fetchTokenMetadata } = await import('../utils/metadata');

    mockPda();
    mockGetAccountInfo.mockResolvedValue(null);

    const connection = { getAccountInfo: mockGetAccountInfo } as any;
    const result = await fetchTokenMetadata(connection, makeMint());

    expect(result).toBeNull();
  });

  it('should return null when account data is empty', async () => {
    const { fetchTokenMetadata } = await import('../utils/metadata');

    mockPda();
    mockGetAccountInfo.mockResolvedValue({ data: Buffer.alloc(0) });

    const connection = { getAccountInfo: mockGetAccountInfo } as any;
    const result = await fetchTokenMetadata(connection, makeMint());

    expect(result).toBeNull();
  });

  it('should return null when account data is corrupt/unparseable', async () => {
    const { fetchTokenMetadata } = await import('../utils/metadata');

    mockPda();
    mockGetAccountInfo.mockResolvedValue({ data: Buffer.from([0, 1, 2]) });

    const connection = { getAccountInfo: mockGetAccountInfo } as any;
    const result = await fetchTokenMetadata(connection, makeMint());

    expect(result).toBeNull();
  });

  it('should return null when RPC call fails (silently)', async () => {
    const { fetchTokenMetadata } = await import('../utils/metadata');

    mockPda();
    mockGetAccountInfo.mockRejectedValue(new Error('RPC error'));

    const connection = { getAccountInfo: mockGetAccountInfo } as any;
    const result = await fetchTokenMetadata(connection, makeMint());

    expect(result).toBeNull();
  });

  it('should handle trailing null bytes in string fields', async () => {
    const { fetchTokenMetadata } = await import('../utils/metadata');

    mockPda();

    const name = 'Test Token';
    const symbol = 'TEST';
    const namePadded = name + '\0'.repeat(20);
    const symbolPadded = symbol + '\0'.repeat(10);

    const nameLen = Buffer.alloc(4);
    nameLen.writeUInt32LE(namePadded.length);
    const symbolLen = Buffer.alloc(4);
    symbolLen.writeUInt32LE(symbolPadded.length);
    const uriLen = Buffer.alloc(4);
    uriLen.writeUInt32LE(0);

    const accountData = Buffer.concat([
      Buffer.alloc(65),
      nameLen,
      Buffer.from(namePadded, 'utf8'),
      symbolLen,
      Buffer.from(symbolPadded, 'utf8'),
      uriLen,
      Buffer.alloc(0),
    ]);

    mockGetAccountInfo.mockResolvedValue({ data: accountData });

    const connection = { getAccountInfo: mockGetAccountInfo } as any;
    const result = await fetchTokenMetadata(connection, makeMint());

    expect(result).toEqual({
      name: 'Test Token',
      symbol: 'TEST',
      uri: undefined,
    });
  });
});
