import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// --- hoisted mock helpers ---

const { mockGetAccountInfo, mockGetMint, mockExit } = vi.hoisted(() => ({
  mockGetAccountInfo: vi.fn(),
  mockGetMint: vi.fn(),
  mockExit: vi.fn((code: number) => {
    throw new Error(`process.exit:${code}`);
  }),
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
    toBase58() { return this._address; }
    toBuffer() { return Buffer.from(this._address); }
    static findProgramAddressSync() {
      return [new MockPublicKey('PDA'.padEnd(44, 'A')), 254];
    }
  };
  return {
    Connection: vi.fn(),
    PublicKey: MockPublicKey,
  };
});

vi.mock('@solana/spl-token', () => ({
  getMint: mockGetMint,
  TOKEN_PROGRAM_ID: { toBase58: () => 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
}));

vi.mock('../utils/connection', () => ({
  safeFetch: vi.fn((fetcher: () => Promise<any>) => fetcher()),
  createConnection: vi.fn(),
}));

function makeMetaBuf(name: string, symbol: string, uri: string): Buffer {
  const nl = Buffer.alloc(4); nl.writeUInt32LE(name.length);
  const sl = Buffer.alloc(4); sl.writeUInt32LE(symbol.length);
  const ul = Buffer.alloc(4); ul.writeUInt32LE(uri.length);
  return Buffer.concat([
    Buffer.alloc(65),
    nl, Buffer.from(name, 'utf8'),
    sl, Buffer.from(symbol, 'utf8'),
    ul, Buffer.from(uri, 'utf8'),
  ]);
}

describe('infoCommand', () => {
  const mint = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
  const auth = 'MintAuthPubkey1234567890123456789012345678901';

  const mintInfo = {
    supply: BigInt('1000000000000'),
    decimals: 6,
    mintAuthority: { toBase58: () => auth },
    freezeAuthority: null,
    isInitialized: true,
  };

  beforeEach(() => {
    mockGetAccountInfo.mockReset();
    mockGetMint.mockReset();
    mockExit.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(process, 'exit').mockImplementation(mockExit);
  });

  afterEach(() => { vi.restoreAllMocks(); });

  it('should exit with error for invalid mint address', async () => {
    const { infoCommand } = await import('../commands/info');
    await expect(infoCommand('bad', {} as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('Invalid Solana mint address'));
  });

  it('should display token info with metadata (name, symbol)', async () => {
    const { infoCommand } = await import('../commands/info');
    mockGetMint.mockResolvedValue(mintInfo);
    mockGetAccountInfo.mockResolvedValue({
      data: makeMetaBuf('USD Coin', 'USDC', 'https://example.com/usdc.json'),
    });

    const conn = { getAccountInfo: mockGetAccountInfo, getBalance: vi.fn() };
    await infoCommand(mint, conn as any);

    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('USD Coin'));
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('USDC'));
  });

  it('should display token info without name/symbol when metadata is null', async () => {
    const { infoCommand } = await import('../commands/info');
    mockGetMint.mockResolvedValue(mintInfo);
    mockGetAccountInfo.mockResolvedValue(null);

    const conn = { getAccountInfo: mockGetAccountInfo, getBalance: vi.fn() };
    await infoCommand(mint, conn as any);

    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Mint Address'));
    expect(console.log).not.toHaveBeenCalledWith(expect.stringContaining('Name'));
    expect(console.log).not.toHaveBeenCalledWith(expect.stringContaining('Symbol'));
  });

  it('should show "No token mint found"', async () => {
    const { infoCommand } = await import('../commands/info');
    mockGetMint.mockRejectedValue(new Error('account does not exist'));
    const conn = { getAccountInfo: mockGetAccountInfo, getBalance: vi.fn() };
    await expect(infoCommand(mint, conn as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('No token mint found'));
  });

  it('should show timeout error', async () => {
    const { infoCommand } = await import('../commands/info');
    mockGetMint.mockRejectedValue(new Error('timed out'));
    const conn = { getAccountInfo: mockGetAccountInfo, getBalance: vi.fn() };
    await expect(infoCommand(mint, conn as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('timed out'));
  });

  it('should show generic error with Details:', async () => {
    const { infoCommand } = await import('../commands/info');
    mockGetMint.mockRejectedValue(new Error('unexpected error'));
    const conn = { getAccountInfo: mockGetAccountInfo, getBalance: vi.fn() };
    await expect(infoCommand(mint, conn as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('Details:'));
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('unexpected error'));
  });

  it('should handle "account not found" as mint not found', async () => {
    const { infoCommand } = await import('../commands/info');
    mockGetMint.mockRejectedValue(new Error('account not found'));
    const conn = { getAccountInfo: mockGetAccountInfo, getBalance: vi.fn() };
    await expect(infoCommand(mint, conn as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('No token mint found'));
  });

  it('should handle "could not find" as mint not found', async () => {
    const { infoCommand } = await import('../commands/info');
    mockGetMint.mockRejectedValue(new Error('could not find'));
    const conn = { getAccountInfo: mockGetAccountInfo, getBalance: vi.fn() };
    await expect(infoCommand(mint, conn as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('No token mint found'));
  });
});
