import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// --- hoisted mock helpers ---

const { mockGetParsedTokenAccountsByOwner, mockGetAccountInfo, mockExit } =
  vi.hoisted(() => ({
    mockGetParsedTokenAccountsByOwner: vi.fn(),
    mockGetAccountInfo: vi.fn(),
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
    toBase58() {
      return this._address;
    }
    toBuffer() {
      return Buffer.from(this._address);
    }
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
  TOKEN_PROGRAM_ID: { toBase58: () => 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
}));

vi.mock('../utils/connection', () => ({
  safeFetch: vi.fn((fetcher: () => Promise<any>) => fetcher()),
  createConnection: vi.fn(),
}));

// --- helpers ---

function makeTokenAccount(mint: string, amount: string, decimals: number, pubkey: string) {
  return {
    pubkey: { toBase58: () => pubkey },
    account: {
      data: {
        parsed: {
          info: { mint, tokenAmount: { amount, decimals } },
        },
      },
    },
  };
}

function makeMetaBuf(name: string, symbol: string, uri: string): Buffer {
  const nl = Buffer.alloc(4); nl.writeUInt32LE(name.length);
  const sl = Buffer.alloc(4); sl.writeUInt32LE(symbol.length);
  const ul = Buffer.alloc(4); ul.writeUInt32LE(uri.length);
  return Buffer.concat([
    Buffer.alloc(65), nl, Buffer.from(name, 'utf8'),
    sl, Buffer.from(symbol, 'utf8'),
    ul, Buffer.from(uri, 'utf8'),
  ]);
}

describe('tokensCommand', () => {
  const addr = '6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt';
  const mintA = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
  const mintB = 'So11111111111111111111111111111111111111112';

  beforeEach(() => {
    mockGetParsedTokenAccountsByOwner.mockReset();
    mockGetAccountInfo.mockReset();
    mockExit.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(process, 'exit').mockImplementation(mockExit);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should exit with error for invalid address', async () => {
    const { tokensCommand } = await import('../commands/tokens');
    await expect(tokensCommand('bad', {} as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('Invalid Solana address'));
  });

  it('should display empty token list when no tokens found', async () => {
    const { tokensCommand } = await import('../commands/tokens');
    mockGetParsedTokenAccountsByOwner.mockResolvedValue({ value: [] });
    const conn = { getParsedTokenAccountsByOwner: mockGetParsedTokenAccountsByOwner, getAccountInfo: mockGetAccountInfo };
    await tokensCommand(addr, conn as any);
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('No SPL token accounts found'));
  });

  it('should display tokens with metadata (name/symbol)', async () => {
    const { tokensCommand } = await import('../commands/tokens');
    mockGetParsedTokenAccountsByOwner.mockResolvedValue({
      value: [makeTokenAccount(mintA, '1000000', 6, 'TokAcc1')],
    });
    mockGetAccountInfo.mockResolvedValue({
      data: makeMetaBuf('USD Coin', 'USDC', 'https://example.com/usdc.json'),
    });
    const conn = { getParsedTokenAccountsByOwner: mockGetParsedTokenAccountsByOwner, getAccountInfo: mockGetAccountInfo };
    await tokensCommand(addr, conn as any);
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('USD Coin'));
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('(USDC)'));
  });

  it('should display "Unknown token" when metadata returns null', async () => {
    const { tokensCommand } = await import('../commands/tokens');
    mockGetParsedTokenAccountsByOwner.mockResolvedValue({
      value: [makeTokenAccount(mintB, '500000000', 9, 'TokAcc2')],
    });
    mockGetAccountInfo.mockResolvedValue(null);
    const conn = { getParsedTokenAccountsByOwner: mockGetParsedTokenAccountsByOwner, getAccountInfo: mockGetAccountInfo };
    await tokensCommand(addr, conn as any);
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Unknown token'));
  });

  it('should show timeout error on token fetch timeout', async () => {
    const { tokensCommand } = await import('../commands/tokens');
    mockGetParsedTokenAccountsByOwner.mockRejectedValue(new Error('timeout exceeded'));
    const conn = { getParsedTokenAccountsByOwner: mockGetParsedTokenAccountsByOwner, getAccountInfo: mockGetAccountInfo };
    await expect(tokensCommand(addr, conn as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('timed out'));
  });

  it('should show account not found error message', async () => {
    const { tokensCommand } = await import('../commands/tokens');
    mockGetParsedTokenAccountsByOwner.mockRejectedValue(new Error('account not found'));
    const conn = { getParsedTokenAccountsByOwner: mockGetParsedTokenAccountsByOwner, getAccountInfo: mockGetAccountInfo };
    await expect(tokensCommand(addr, conn as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('account was not found'));
  });

  it('should show generic error with Details:', async () => {
    const { tokensCommand } = await import('../commands/tokens');
    mockGetParsedTokenAccountsByOwner.mockRejectedValue(new Error('some random error'));
    const conn = { getParsedTokenAccountsByOwner: mockGetParsedTokenAccountsByOwner, getAccountInfo: mockGetAccountInfo };
    await expect(tokensCommand(addr, conn as any)).rejects.toThrow('process.exit:1');
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('Details:'));
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('some random error'));
  });

  it('should handle mixed allSettled results (some fulfilled, some rejected)', async () => {
    const { tokensCommand } = await import('../commands/tokens');
    mockGetParsedTokenAccountsByOwner.mockResolvedValue({
      value: [
        makeTokenAccount(mintA, '2000000', 6, 'Acc1'),
        makeTokenAccount(mintB, '300000000', 9, 'Acc2'),
      ],
    });
    mockGetAccountInfo
      .mockResolvedValueOnce({ data: makeMetaBuf('USD Coin', 'USDC', 'https://example.com/usdc.json') })
      .mockRejectedValueOnce(new Error('metadata fetch error'));
    const conn = { getParsedTokenAccountsByOwner: mockGetParsedTokenAccountsByOwner, getAccountInfo: mockGetAccountInfo };
    await tokensCommand(addr, conn as any);
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('USD Coin'));
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Unknown token'));
  });
});
