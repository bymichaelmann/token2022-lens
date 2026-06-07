#!/usr/bin/env node

import { Command } from 'commander';
import { createConnection } from './utils/connection';
import { balanceCommand } from './commands/balance';
import { tokensCommand } from './commands/tokens';
import { infoCommand } from './commands/info';
import { displayHelp } from './utils/display';

// ─── CLI Setup ─────────────────────────────────────────────────────

const program = new Command();

program
  .name('sol-token-cli')
  .description(
    'A public-good CLI tool for Solana developers — query token accounts, ' +
      'SOL balances, and token metadata on Solana mainnet',
  )
  .version('1.0.0')
  .option('-r, --rpc <url>', 'Custom RPC endpoint (default: https://api.mainnet-beta.solana.com)')
  .addHelpText(
    'after',
    `
Examples:
  sol-token-cli balance 6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt
  sol-token-cli tokens  6F5q4tbCjHMGhgCGKQidbQ5pLdNbNnL1dPqcBqzveLdt
  sol-token-cli info    So11111111111111111111111111111111111111112
  sol-token-cli info    EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v

Environment:
  SOLANA_RPC_URL  Custom RPC endpoint via environment variable

This tool is open-source (MIT) — a public good for the Solana developer community.
    `,
  );

// ─── Commands ──────────────────────────────────────────────────────

program
  .command('balance')
  .description('Check SOL balance of a wallet address')
  .argument('<address>', 'Solana wallet address (base58)')
  .action(async (address: string) => {
    const opts = program.optsWithGlobals();
    const connection = createConnection(opts.rpc);
    await balanceCommand(address, connection);
  });

program
  .command('tokens')
  .description('List all SPL token accounts for a wallet')
  .argument('<address>', 'Solana wallet address (base58)')
  .action(async (address: string) => {
    const opts = program.optsWithGlobals();
    const connection = createConnection(opts.rpc);
    await tokensCommand(address, connection);
  });

program
  .command('info')
  .description('Show token metadata for a mint address')
  .argument('<mint>', 'SPL token mint address (base58)')
  .action(async (mint: string) => {
    const opts = program.optsWithGlobals();
    const connection = createConnection(opts.rpc);
    await infoCommand(mint, connection);
  });

// ─── No arguments → show help with examples ─────────────────────

if (process.argv.length <= 2) {
  displayHelp();
  process.exit(0);
}

program.parse(process.argv);
