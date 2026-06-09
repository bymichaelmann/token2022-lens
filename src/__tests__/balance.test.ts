import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// --- hoisted mock helpers ---

const { mockGetBalance, mockExit } = vi.hoisted(() => ({
  mockGetBalance: vi.fn(),
  mockExit: vi.fn((code: number) => {
    throw new Error(`process.exit:${code}`);
  }),
}));

// --- mock @solana/web3.js (needed by commands/balance.ts imports) ---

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

// --- mock safeFetch: pass through to the fetcher (no real delays) ---

vi.mock('../utils/connection', () => ({
  safeFetch: vi.fn((fetcher: () => Promise<any>) => fetcher()),
  createConnection: vi.fn(),
}));

describe('balanceCommand', () => {
  const validAddress = '6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt';

  beforeEach(() => {
    mockGetBalance.mockReset();
    mockExit.mockClear();

    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(process, 'exit').mockImplementation(mockExit);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should exit with error for invalid address', async () => {
    const { balanceCommand } = await import('../commands/balance');

    await expect(balanceCommand('bad', {} as any)).rejects.toThrow(
      'process.exit:1',
    );

    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('Invalid Solana address'),
    );
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('bad'),
    );
  });

  it('should display formatted balance for valid address', async () => {
    const { balanceCommand } = await import('../commands/balance');

    mockGetBalance.mockResolvedValue(1_500_000_000);

    // Use a plain object as connection — safeFetch will call getBalance on it
    const connection = { getBalance: mockGetBalance };

    await balanceCommand(validAddress, connection as any);

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('SOL Balance Check'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('1.5000 SOL'),
    );
  });

  it('should show timeout error when balance fetch times out', async () => {
    const { balanceCommand } = await import('../commands/balance');

    mockGetBalance.mockRejectedValue(new Error('request timed out'));

    const connection = { getBalance: mockGetBalance };

    await expect(
      balanceCommand(validAddress, connection as any),
    ).rejects.toThrow('process.exit:1');

    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('timed out'),
    );
  });

  it('should show generic error for non-timeout errors', async () => {
    const { balanceCommand } = await import('../commands/balance');

    mockGetBalance.mockRejectedValue(new Error('network error'));

    const connection = { getBalance: mockGetBalance };

    await expect(
      balanceCommand(validAddress, connection as any),
    ).rejects.toThrow('process.exit:1');

    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('Details:'),
    );
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('network error'),
    );
  });

  it('should show generic error for account-not-found (no special handling in balance)', async () => {
    const { balanceCommand } = await import('../commands/balance');

    mockGetBalance.mockRejectedValue(new Error('account not found'));

    const connection = { getBalance: mockGetBalance };

    await expect(
      balanceCommand(validAddress, connection as any),
    ).rejects.toThrow('process.exit:1');

    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('Details:'),
    );
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('account not found'),
    );
  });
});
