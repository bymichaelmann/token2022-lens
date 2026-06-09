import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// --- hoisted mock helpers ---

const { mockBalanceCommand, mockTokensCommand, mockInfoCommand, mockDisplayHelp } =
  vi.hoisted(() => ({
    mockBalanceCommand: vi.fn(),
    mockTokensCommand: vi.fn(),
    mockInfoCommand: vi.fn(),
    mockDisplayHelp: vi.fn(),
  }));

// --- mock all dependencies at the top level ---

vi.mock('../commands/balance', () => ({
  balanceCommand: mockBalanceCommand,
}));

vi.mock('../commands/tokens', () => ({
  tokensCommand: mockTokensCommand,
}));

vi.mock('../commands/info', () => ({
  infoCommand: mockInfoCommand,
}));

vi.mock('../utils/display', () => ({
  displayHelp: mockDisplayHelp,
}));

vi.mock('../utils/connection', () => ({
  createConnection: () => ({}),
}));

describe('CLI argument parsing', () => {
  const savedArgv = process.argv;

  beforeEach(() => {
    mockBalanceCommand.mockReset();
    mockTokensCommand.mockReset();
    mockInfoCommand.mockReset();
    mockDisplayHelp.mockReset();

    vi.spyOn(process, 'exit').mockImplementation((() => {
      throw new Error('process.exit called');
    }) as any);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    process.argv = savedArgv;
    vi.restoreAllMocks();
  });

  it('should call balanceCommand for "balance" with valid address', async () => {
    vi.resetModules();
    process.argv = ['node', 'index.js', 'balance', '6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt'];

    await import('../index');

    expect(mockBalanceCommand).toHaveBeenCalledWith(
      '6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt',
      expect.any(Object),
    );
  });

  it('should call tokensCommand for "tokens" with valid address', async () => {
    vi.resetModules();
    process.argv = ['node', 'index.js', 'tokens', '6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt'];

    await import('../index');

    expect(mockTokensCommand).toHaveBeenCalledWith(
      '6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt',
      expect.any(Object),
    );
  });

  it('should call infoCommand for "info" with valid mint', async () => {
    vi.resetModules();
    process.argv = ['node', 'index.js', 'info', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'];

    await import('../index');

    expect(mockInfoCommand).toHaveBeenCalledWith(
      'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      expect.any(Object),
    );
  });

  it('should call displayHelp and exit when no arguments provided', async () => {
    vi.resetModules();
    process.argv = ['node', 'index.js'];

    await expect(import('../index')).rejects.toThrow('process.exit called');

    expect(mockDisplayHelp).toHaveBeenCalled();
  });

  it('should exit with error for invalid command', async () => {
    vi.resetModules();
    process.argv = ['node', 'index.js', 'invalid-command'];

    await expect(import('../index')).rejects.toThrow('process.exit called');
  });
});
