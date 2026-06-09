import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  formatSolBalance,
  formatTokenBalance,
  displayBalance,
  displayTokenAccounts,
  displayTokenInfo,
  displayHelp,
} from '../utils/display';

describe('formatSolBalance', () => {
  it('should convert lamports to SOL correctly', () => {
    expect(formatSolBalance(1_500_000_000)).toBe('1.5000 SOL');
  });

  it('should handle zero lamports', () => {
    expect(formatSolBalance(0)).toBe('0.0000 SOL');
  });

  it('should handle small amounts with high precision', () => {
    // 1 lamport = 0.000000001 SOL
    const result = formatSolBalance(1);
    expect(result).toMatch(/0\.00000000[\d]+ SOL/);
    expect(result).toContain('SOL');
  });

  it('should use locale formatting for large numbers', () => {
    const result = formatSolBalance(1_234_567_890_123); // 1234.567890123 SOL
    expect(result).toContain('SOL');
    expect(result).toContain(',');
  });
});

describe('formatTokenBalance', () => {
  it('should convert raw token amount using decimals', () => {
    expect(formatTokenBalance('1000000', 6)).toBe('1.00');
  });

  it('should handle zero amount', () => {
    expect(formatTokenBalance('0', 6)).toBe('0.00');
  });

  it('should handle number input', () => {
    expect(formatTokenBalance(500000000, 9)).toBe('0.50');
  });

  it('should use appropriate decimal places', () => {
    // 6 decimals, should show at least 2, max 6
    const result = formatTokenBalance('1234567', 6);
    expect(result).toBe('1.234567');
  });
});

describe('displayBalance', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should print correct header, address and balance', () => {
    displayBalance('TestAddress123', 2_000_000_000);

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('SOL Balance Check'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('TestAddress123'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('2.0000 SOL'),
    );
  });
});

describe('displayTokenAccounts', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should print "No SPL token accounts found" for empty array', () => {
    displayTokenAccounts('WalletAddr123', []);

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('No SPL token accounts found'),
    );
  });

  it('should display accounts with metadata (name and symbol)', () => {
    const accounts = [
      {
        address: 'TokenAcc1',
        mint: 'MintAddr1',
        balance: '1000000',
        decimals: 6,
        metadata: { name: 'USD Coin', symbol: 'USDC' },
      },
    ];

    displayTokenAccounts('WalletAddr123', accounts);

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('USD Coin'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('(USDC)'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('TokenAcc1'),
    );
  });

  it('should display "Unknown token" when metadata is null', () => {
    const accounts = [
      {
        address: 'TokenAcc2',
        mint: 'MintAddr2',
        balance: '500000000',
        decimals: 9,
        metadata: null,
      },
    ];

    displayTokenAccounts('WalletAddr123', accounts);

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Unknown token'),
    );
  });

  it('should display multiple accounts', () => {
    const accounts = [
      {
        address: 'Acc1',
        mint: 'Mint1',
        balance: '1000000',
        decimals: 6,
        metadata: { name: 'Token A', symbol: 'TA' },
      },
      {
        address: 'Acc2',
        mint: 'Mint2',
        balance: '2000000',
        decimals: 9,
        metadata: null,
      },
    ];

    displayTokenAccounts('WalletAddr123', accounts);

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Token A'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Unknown token'),
    );
  });
});

describe('displayTokenInfo', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should display full info with metadata name/symbol/uri', () => {
    displayTokenInfo('MintAddr1', {
      supply: '1000000000',
      decimals: 6,
      mintAuthority: 'Auth1',
      freezeAuthority: null,
      isInitialized: true,
      metadata: { name: 'Test Token', symbol: 'TST', uri: 'https://example.com/tst.json' },
    });

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Test Token'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('TST'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Metadata URI'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('example.com'),
    );
  });

  it('should omit name/symbol when metadata is null', () => {
    displayTokenInfo('MintAddr2', {
      supply: '500000000',
      decimals: 9,
      mintAuthority: null,
      freezeAuthority: null,
      isInitialized: true,
      metadata: null,
    });

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Mint Address'),
    );
    expect(console.log).not.toHaveBeenCalledWith(
      expect.stringContaining('Name'),
    );
    expect(console.log).not.toHaveBeenCalledWith(
      expect.stringContaining('Symbol'),
    );
    // Should show "None (immutable)" for null mint authority
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('None (immutable)'),
    );
  });

  it('should show freeze authority when present', () => {
    displayTokenInfo('MintAddr3', {
      supply: '1000000',
      decimals: 2,
      mintAuthority: 'Auth2',
      freezeAuthority: 'FreezeAuth1',
      isInitialized: true,
      metadata: null,
    });

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Freeze Authority'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('FreezeAuth1'),
    );
  });
});

describe('displayHelp', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should print help text without error', () => {
    displayHelp();

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('sol-token-cli'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('USAGE'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('balance'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('tokens'),
    );
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('info'),
    );
  });
});
