/**
 * DCC Lending Protocol — Zod Schemas for Runtime Validation
 *
 * Every configuration value is validated at load time.
 * Invalid configs fail loudly rather than silently.
 */

import { z } from 'zod';

// ─── Chain Config ──────────────────────────────────────────

export const ChainConfigSchema = z.object({
  chainId: z.string().length(1, 'Chain ID must be single character (T=testnet, W=mainnet)'),
  chainName: z.enum(['testnet', 'mainnet', 'custom']),
  nodeUrl: z.string().url('Node URL must be a valid URL'),
  explorerUrl: z.string().url().optional(),
  dataServiceUrl: z.string().url().optional(),
});

export type ChainConfig = z.infer<typeof ChainConfigSchema>;

// ─── Interest Rate Model ───────────────────────────────────

export const InterestRateModelSchema = z
  .object({
    baseRateBps: z.bigint().nonnegative('Base rate must be >= 0'),
    slope1Bps: z.bigint().nonnegative('Slope1 must be >= 0'),
    slope2Bps: z.bigint().nonnegative('Slope2 must be >= 0'),
    kinkUtilizationBps: z
      .bigint()
      .positive('Kink must be > 0')
      .refine((v) => v <= 10_000n, 'Kink must be <= 10000 bps'),
  })
  .strict();

export type InterestRateModel = z.infer<typeof InterestRateModelSchema>;

// ─── Market Config ─────────────────────────────────────────

export const MarketConfigSchema = z
  .object({
    marketId: z
      .string()
      .min(1)
      .max(32)
      .regex(/^[A-Z0-9_]+$/, 'Market ID must be uppercase alphanumeric with underscores'),
    collateralAssetId: z.string().min(1, 'Collateral asset ID required'),
    borrowAssetId: z.string().min(1, 'Borrow asset ID required'),
    collateralDecimals: z.number().int().min(0).max(18),
    borrowDecimals: z.number().int().min(0).max(18),
    oracleKey: z.string().min(1, 'Oracle key required'),

    // Risk parameters (all in basis points)
    maxLtvBps: z
      .bigint()
      .refine((v) => v >= 100n && v <= 9_400n, 'maxLTV must be in [100, 9400] bps'),
    liquidationThresholdBps: z
      .bigint()
      .refine((v) => v >= 200n && v <= 9_500n, 'Liquidation threshold must be in [200, 9500] bps'),
    liquidationBonusBps: z
      .bigint()
      .refine((v) => v >= 0n && v <= 2_000n, 'Liquidation bonus must be in [0, 2000] bps'),
    reserveFactorBps: z
      .bigint()
      .refine((v) => v >= 0n && v <= 5_000n, 'Reserve factor must be in [0, 5000] bps'),
    closeFactorBps: z
      .bigint()
      .refine((v) => v >= 2_500n && v <= 10_000n, 'Close factor must be in [2500, 10000] bps'),

    // Caps (in smallest asset unit)
    supplyCap: z.bigint().positive('Supply cap must be > 0'),
    borrowCap: z.bigint().positive('Borrow cap must be > 0'),

    // Interest rate model
    interestRateModel: InterestRateModelSchema,
  })
  .strict()
  .refine((m) => m.maxLtvBps < m.liquidationThresholdBps, {
    message: 'maxLTV must be strictly less than liquidation threshold',
    path: ['maxLtvBps'],
  })
  .refine((m) => m.collateralAssetId !== m.borrowAssetId, {
    message: 'Collateral and borrow assets must be different',
    path: ['borrowAssetId'],
  });

export type MarketConfig = z.infer<typeof MarketConfigSchema>;

// ─── Oracle Config ─────────────────────────────────────────

export const OracleSourceConfigSchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
  weight: z.number().positive().default(1),
  timeoutMs: z.number().positive().default(5000),
  enabled: z.boolean().default(true),
});

export type OracleSourceConfig = z.infer<typeof OracleSourceConfigSchema>;

export const OracleAssetConfigSchema = z.object({
  assetId: z.string().min(1),
  symbol: z.string().min(1),
  sources: z.array(OracleSourceConfigSchema).min(1, 'At least one oracle source required'),
  stalenessLimitMs: z.number().positive(),
  heartbeatMs: z.number().positive(),
  deviationThresholdBps: z.number().positive(),
  maxPriceChangeBps: z.number().positive(),
});

export type OracleAssetConfig = z.infer<typeof OracleAssetConfigSchema>;

export const OracleConfigSchema = z.object({
  publisherSeedEnvVar: z
    .string()
    .default('ORACLE_PUBLISHER_SEED')
    .describe('Env var name containing publisher seed (never the seed itself)'),
  oracleContractAddress: z.string().min(1),
  assets: z.array(OracleAssetConfigSchema).min(1),
  port: z.number().positive().default(3010),
});

export type OracleConfig = z.infer<typeof OracleConfigSchema>;

// ─── Position Snapshot (for SDK/indexer) ───────────────────

export const PositionSnapshotSchema = z.object({
  marketId: z.string(),
  userAddress: z.string(),
  supplied: z.bigint().nonnegative(),
  collateralEnabled: z.boolean(),
  borrowPrincipal: z.bigint().nonnegative(),
  borrowIndexSnapshot: z.bigint().nonnegative(),
  lastActionTimestamp: z.bigint().nonnegative(),
});

export type PositionSnapshot = z.infer<typeof PositionSnapshotSchema>;

// ─── Market State Snapshot ─────────────────────────────────

export const MarketStateSchema = z.object({
  marketId: z.string(),
  totalSupplied: z.bigint().nonnegative(),
  totalBorrowed: z.bigint().nonnegative(),
  totalReserves: z.bigint().nonnegative(),
  borrowIndex: z.bigint().positive(),
  lastAccrualTimestamp: z.bigint().nonnegative(),
  paused: z.boolean(),
  borrowPaused: z.boolean(),
  withdrawPaused: z.boolean(),
  liquidationPaused: z.boolean(),
});

export type MarketState = z.infer<typeof MarketStateSchema>;

// ─── Address Map ───────────────────────────────────────────

export const AddressMapSchema = z.object({
  lendingPool: z.string().min(1, 'Lending pool address required'),
  oracleContract: z.string().min(1, 'Oracle contract address required'),
  treasury: z.string().min(1, 'Treasury address required'),
});

export type AddressMap = z.infer<typeof AddressMapSchema>;

// ─── Environment Config ────────────────────────────────────

export const EnvironmentConfigSchema = z.object({
  chain: ChainConfigSchema,
  addresses: AddressMapSchema,
  markets: z.array(MarketConfigSchema).min(1, 'At least one market must be configured'),
});

export type EnvironmentConfig = z.infer<typeof EnvironmentConfigSchema>;
