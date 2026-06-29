#!/usr/bin/env node

import { Command } from 'commander';
import { createConnection } from '../utils/connection';
import { inspectMint } from '../lib/inspectMint';
import { inspectAccount } from '../lib/inspectAccount';
import { scanWallet } from '../lib/scanWallet';
import { assessRisk } from '../lib/risk';
import type { DecodedMint, DecodedAccount, RiskReport } from '../lib/types';

// ─── CLI Setup ────────────────────────────────────────────────────

const program = new Command();

program
  .name('lens')
  .description(
    'Decoding and risk-assessment engine for SPL Token-2022 (Token Extensions)',
  )
  .version('0.1.0')
  .option('-r, --rpc <url>', 'Custom RPC endpoint (default: https://api.mainnet-beta.solana.com)');

// ─── inspect-mint ─────────────────────────────────────────────────

program
  .command('inspect-mint')
  .description('Decode a Token-2022 mint with all extensions')
  .argument('<mint>', 'Token mint address (base58)')
  .action(async (mint: string) => {
    const opts = program.optsWithGlobals();
    const connection = createConnection(opts.rpc);

    try {
      const decoded = await inspectMint(connection, mint);
      if (!decoded) {
        console.error(`❌ Mint ${mint} not found`);
        process.exit(1);
      }
      printMint(decoded);
    } catch (err: any) {
      console.error(`❌ Error: ${err.message}`);
      process.exit(1);
    }
  });

// ─── inspect-account ──────────────────────────────────────────────

program
  .command('inspect-account')
  .description('Decode a Token-2022 token account with all extensions')
  .argument('<address>', 'Token account address (base58)')
  .action(async (address: string) => {
    const opts = program.optsWithGlobals();
    const connection = createConnection(opts.rpc);

    try {
      const decoded = await inspectAccount(connection, address);
      if (!decoded) {
        console.error(`❌ Account ${address} not found`);
        process.exit(1);
      }
      printAccount(decoded);
    } catch (err: any) {
      console.error(`❌ Error: ${err.message}`);
      process.exit(1);
    }
  });

// ─── risk ─────────────────────────────────────────────────────────

program
  .command('risk')
  .description('Assess risk for a Token-2022 mint')
  .argument('<mint>', 'Token mint address (base58)')
  .action(async (mint: string) => {
    const opts = program.optsWithGlobals();
    const connection = createConnection(opts.rpc);

    try {
      const decoded = await inspectMint(connection, mint);
      if (!decoded) {
        console.error(`❌ Mint ${mint} not found`);
        process.exit(1);
      }
      const report = assessRisk(decoded);
      printRiskReport(report);
    } catch (err: any) {
      console.error(`❌ Error: ${err.message}`);
      process.exit(1);
    }
  });

// ─── scan-wallet ─────────────────────────────────────────────────

program
  .command('scan-wallet')
  .description('Scan a wallet for all SPL Token and Token-2022 accounts')
  .argument('<address>', 'Wallet address (base58)')
  .action(async (address: string) => {
    const opts = program.optsWithGlobals();
    const connection = createConnection(opts.rpc);

    try {
      const result = await scanWallet(connection, address);
      console.log(`\n  Wallet: ${result.ownerAddress}`);
      console.log(`  Token accounts: ${result.totalAssets}\n`);
      for (let i = 0; i < result.assets.length; i++) {
        const a = result.assets[i];
        console.log(`  ── Account #${i + 1} ──────────────────────────`);
        console.log(`     Mint     : ${a.mint}`);
        console.log(`     Account  : ${a.account}`);
        console.log(`     Balance  : ${a.amount.toString()}`);
        console.log(`     Decimals : ${a.decimals}`);
        if (a.name || a.symbol) {
          console.log(`     Name     : ${a.name ?? 'Unknown'}`);
          console.log(`     Symbol   : ${a.symbol ?? ' Unknown'}`);
        }
        console.log();
      }
    } catch (err: any) {
      console.error(`❌ Error: ${err.message}`);
      process.exit(1);
    }
  });

// ─── No args → show help ─────────────────────────────────────

if (process.argv.length <= 2) {
  program.outputHelp();
  process.exit(0);
}

program.parse(process.argv);

// ─── Output helpers ───────────────────────────────────────────────

function printMint(mint: DecodedMint): void {
  console.log(`\n  Mint Address : ${mint.address}`);
  console.log(`  Program      : ${mint.programId}`);
  console.log(`  Supply       : ${mint.supply.toString()}`);
  console.log(`  Decimals     : ${mint.decimals}`);
  console.log(`  Mint Auth    : ${mint.mintAuthority ?? '❌ (immutable)'}`);
  console.log(`  Freeze Auth  : ${mint.freezeAuthority ?? '❌ (none)'}`);
  console.log(`  Initialized  : ${mint.isInitialized}`);
  console.log();

  const ext = mint.extensions;

  if (ext.transferFeeConfig) {
    console.log(`  ⚡ Transfer Fee Config:`);
    console.log(`     Authority  : ${ext.transferFeeConfig.transferFeeConfigAuthority ?? 'none'}`);
    console.log(`     Withdraw   : ${ext.transferFeeConfig.withdrawWithheldAuthority ?? 'none'}`);
    console.log(`     Fee (bps)  : ${ext.transferFeeConfig.newerTransferFee?.transferFeeBasisPoints ?? '(none)'}`);
    console.log(`     Max Fee    : ${ext.transferFeeConfig.newerTransferFee?.maximumFee?.toString() ?? '(none)'}`);
  }

  if (ext.transferHook) {
    console.log(`  ⚡ Transfer Hook:`);
    console.log(`     Auth       : ${ext.transferHook.authority ?? 'none'}`);
    console.log(`     Program    : ${ext.transferHook.programId ?? 'none'}`);
  }

  if (ext.permanentDelegate) {
    console.log(`  ⚡ Permanent Delegate: ${ext.permanentDelegate.delegate ?? 'none'}`);
  }

  if (ext.mintCloseAuthority) {
    console.log(`  ⚡ Close Authority: ${ext.mintCloseAuthority.closeAuthority ?? 'none'}`);
  }

  if (ext.immutableOwner?.enabled) console.log(`  🛡 Immutable Owner`);
  if (ext.nonTransferable?.enabled) console.log(`  🚫 Non-Transferable`);
  if (ext.memoRequired?.enabled) console.log(`  📝 Memo Required`);
  if (ext.defaultAccountState) console.log(`  📦 Default State: ${ext.defaultAccountState.accountState}`);
  if (ext.metadataPointer) console.log(`  🏷 Metadata Pointer: ${ext.metadataPointer.metadataAddress ?? 'pending'}`);
  if (ext.interestBearingConfig) console.log(`  💰 Interest Rate: ${ext.interestBearingConfig.currentRate}`);
  if (ext.confidentialTransferMint) console.log(`  🔒 Confidential Transfers`);
  if (ext.groupPointer?.groupAddress) console.log(`  👥 Group: ${ext.groupPointer.groupAddress}`);
  if (ext.cpiGuard?.enabled) console.log(`  🛡 CPI Guard`);
  console.log();
}

function printAccount(account: DecodedAccount): void {
  console.log(`\n  Account    : ${account.address}`);
  console.log(`  Program    : ${account.programId}`);
  console.log(`  Mint       : ${account.mint}`);
  console.log(`  Owner      : ${account.owner}`);
  console.log(`  Amount     : ${account.amount.toString()}`);
  console.log(`  Delegate   : ${account.delegate ?? 'none'}`);
  console.log(`  Frozen     : ${account.isFrozen}`);
  console.log(`  Native     : ${account.isNative}`);
  console.log(`  Close Auth : ${account.closeAuthority ?? 'none'}`);

  const ext = account.extensions;
  if (ext.immutableOwner?.enabled) console.log(`  🛡 Immutable Owner`);
  if (ext.memoRequired?.enabled) console.log(`  📝 Memo Required`);
  if (ext.transferFeeAmount) console.log(`  💰 Withheld Fees: ${ext.transferFeeAmount.withheldAmount}`);
  if (ext.cpiGuard?.lockCpi) console.log(`  🛡 CPI Guard (locked)`);
  console.log();
}

function printRiskReport(report: RiskReport): void {
  console.log(`\n  📊 Risk Assessment: ${report.mintAddress}`);
  console.log(`  ─────────────────────────────────────`);
  console.log(`  Overall: ${report.overallSeverity.toUpperCase()}`);
  console.log(`  ${report.summary}`);
  console.log();

  if (report.factors.length > 0) {
    for (const factor of report.factors) {
      const icon =
        factor.severity === 'critical'
          ? '🔴'
          : factor.severity === 'high'
            ? '🟠'
            : factor.severity === 'medium'
              ? '🟡'
              : '🟢';
      console.log(`  ${icon} [${factor.severity.toUpperCase()}] ${factor.name}`);
      console.log(`     ${factor.description}`);
      console.log();
    }
  }
}
