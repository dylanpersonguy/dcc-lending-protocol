/**
 * DCC Lending Protocol — Contract Deployment Script
 *
 * Deploys the lending pool RIDE contract to DecentralChain testnet or mainnet.
 * Handles: compile, deploy, initialize, add initial markets, set oracle prices.
 *
 * Usage:
 *   pnpm deploy:testnet   # Deploy to testnet
 *   pnpm deploy:mainnet   # Deploy to mainnet (requires DEPLOY_ENV=mainnet)
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// NOTE: These imports reference the DecentralChain JS library.
// In production, use: import { ... } from '@decentral-chain/js-sdk';
// For now we define the expected interface.

interface DeployConfig {
  nodeUrl: string;
  chainId: string;
  adminSeed: string;
  oracleFeederAddress: string;
}

interface MarketParams {
  marketId: string;
  collateralAsset: string;
  borrowAsset: string;
  collateralDecimals: number;
  borrowDecimals: number;
  maxLtvBps: number;
  liquidationThresholdBps: number;
  liquidationBonusBps: number;
  closeFactorBps: number;
  reserveFactorBps: number;
  supplyCap: number;
  borrowCap: number;
  baseRateBps: number;
  kinkBps: number;
  slope1Bps: number;
  slope2Bps: number;
}

function loadConfig(): DeployConfig {
  const env = process.env.DEPLOY_ENV ?? 'testnet';

  return {
    nodeUrl:
      env === 'mainnet'
        ? process.env.MAINNET_NODE_URL ?? 'https://nodes.decentralchain.io'
        : process.env.TESTNET_NODE_URL ?? 'https://testnet.decentralchain.io',
    chainId: env === 'mainnet' ? 'W' : 'T',
    adminSeed: process.env.ADMIN_SEED ?? '',
    oracleFeederAddress: process.env.ORACLE_FEEDER_ADDRESS ?? '',
  };
}

function loadContract(): string {
  const contractPath = resolve(__dirname, '../contracts/lending_pool.ride');
  return readFileSync(contractPath, 'utf-8');
}

// Default testnet markets
function getInitialMarkets(): MarketParams[] {
  return [
    {
      marketId: 'DCC_USDN',
      collateralAsset: 'WAVES', // DCC native token
      borrowAsset: '<USDN_ASSET_ID>', // Replace with actual USDN asset ID
      collateralDecimals: 8,
      borrowDecimals: 6,
      maxLtvBps: 7000,
      liquidationThresholdBps: 8000,
      liquidationBonusBps: 500,
      closeFactorBps: 5000,
      reserveFactorBps: 1000,
      supplyCap: 0, // No cap
      borrowCap: 0,
      baseRateBps: 200,
      kinkBps: 8000,
      slope1Bps: 400,
      slope2Bps: 7500,
    },
  ];
}

async function deploy() {
  const config = loadConfig();

  if (!config.adminSeed) {
    console.error('ERROR: ADMIN_SEED environment variable is required');
    process.exit(1);
  }

  if (!config.oracleFeederAddress) {
    console.error('ERROR: ORACLE_FEEDER_ADDRESS environment variable is required');
    process.exit(1);
  }

  console.log(`\n=== DCC Lending Protocol Deployment ===`);
  console.log(`Node:     ${config.nodeUrl}`);
  console.log(`Chain ID: ${config.chainId}`);
  console.log(`Oracle:   ${config.oracleFeederAddress}`);
  console.log();

  const contractSource = loadContract();
  console.log(`Contract loaded (${contractSource.length} bytes)`);

  // ─── Step 1: Compile and deploy the contract ───────────────────────────
  console.log('\n[1/4] Compiling and deploying contract...');

  // In production, this would use the DecentralChain SDK:
  //
  // const { setScript, broadcast, waitForTx } = require('@decentral-chain/js-sdk');
  //
  // const compiledScript = await compile(contractSource, { nodeUrl: config.nodeUrl });
  // const deployTx = setScript({
  //   script: compiledScript,
  //   chainId: config.chainId,
  //   fee: 1_400_000, // 0.014 DCC for dApp scripts
  // }, config.adminSeed);
  // const result = await broadcast(deployTx, config.nodeUrl);
  // await waitForTx(result.id, { nodeUrl: config.nodeUrl });
  //
  // console.log(`Deploy tx: ${result.id}`);

  console.log('  [STUB] Contract deployment — replace with actual SDK calls');

  // ─── Step 2: Initialize the contract ───────────────────────────────────
  console.log('\n[2/4] Initializing contract...');

  // const { invokeScript } = require('@decentral-chain/js-sdk');
  //
  // const initTx = invokeScript({
  //   dApp: contractAddress,
  //   call: {
  //     function: 'initialize',
  //     args: [
  //       { type: 'string', value: adminAddress },
  //       { type: 'string', value: config.oracleFeederAddress },
  //     ],
  //   },
  //   chainId: config.chainId,
  //   fee: 500_000,
  // }, config.adminSeed);
  // await broadcast(initTx, config.nodeUrl);

  console.log('  [STUB] Contract initialization — replace with actual SDK calls');

  // ─── Step 3: Add initial markets ───────────────────────────────────────
  console.log('\n[3/4] Adding initial markets...');

  const markets = getInitialMarkets();
  for (const market of markets) {
    console.log(`  Adding market: ${market.marketId}`);

    // const addMarketTx = invokeScript({
    //   dApp: contractAddress,
    //   call: {
    //     function: 'addMarket',
    //     args: [
    //       { type: 'string', value: market.marketId },
    //       { type: 'string', value: market.collateralAsset },
    //       { type: 'string', value: market.borrowAsset },
    //       { type: 'integer', value: market.collateralDecimals },
    //       { type: 'integer', value: market.borrowDecimals },
    //       { type: 'integer', value: market.maxLtvBps },
    //       { type: 'integer', value: market.liquidationThresholdBps },
    //       { type: 'integer', value: market.liquidationBonusBps },
    //       { type: 'integer', value: market.closeFactorBps },
    //       { type: 'integer', value: market.reserveFactorBps },
    //       { type: 'integer', value: market.supplyCap },
    //       { type: 'integer', value: market.borrowCap },
    //       { type: 'integer', value: market.baseRateBps },
    //       { type: 'integer', value: market.kinkBps },
    //       { type: 'integer', value: market.slope1Bps },
    //       { type: 'integer', value: market.slope2Bps },
    //     ],
    //   },
    //   chainId: config.chainId,
    //   fee: 500_000,
    // }, config.adminSeed);
    // await broadcast(addMarketTx, config.nodeUrl);

    console.log(`  [STUB] Market ${market.marketId} added`);
  }

  // ─── Step 4: Set initial oracle prices ─────────────────────────────────
  console.log('\n[4/4] Setting initial oracle prices...');
  console.log('  [STUB] Oracle price setup — run oracle publisher service');

  console.log('\n=== Deployment Complete ===\n');
  console.log('Next steps:');
  console.log('  1. Start the oracle publisher service to feed prices');
  console.log('  2. Verify contract state on explorer');
  console.log('  3. Test deposit/borrow flow with small amounts');
  console.log('  4. Start the liquidator bot');
  console.log();
}

deploy().catch((err) => {
  console.error('Deployment failed:', err);
  process.exit(1);
});
