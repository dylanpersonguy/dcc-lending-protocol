/**
 * DCC Lending Protocol — SDK Config Loader
 *
 * Loads and validates protocol configuration from environment
 * variables and static config files.
 */

import { z } from 'zod';

/**
 * Environment configuration schema for the SDK.
 * Validated at runtime to catch configuration errors early.
 */
export const SdkConfigSchema = z.object({
  nodeUrl: z.string().url(),
  chainId: z.string().length(1),
  lendingPoolAddress: z.string().min(1),
  oracleContractAddress: z.string().min(1),
  indexerApiUrl: z.string().url().optional(),
});

export type SdkConfig = z.infer<typeof SdkConfigSchema>;

/**
 * Load SDK configuration from environment variables.
 *
 * Looks for:
 *   - DCC_NODE_URL or VITE_NODE_URL
 *   - DCC_CHAIN_ID or VITE_CHAIN_ID
 *   - LENDING_POOL_ADDRESS or VITE_LENDING_POOL_ADDRESS
 *   - ORACLE_CONTRACT_ADDRESS or VITE_ORACLE_ADDRESS
 *   - INDEXER_API_URL or VITE_INDEXER_API_URL
 *
 * @param env - environment variable map (defaults to process.env)
 * @throws {ZodError} if required variables are missing or invalid
 */
export function loadSdkConfig(env: Record<string, string | undefined> = {}): SdkConfig {
  const raw = {
    nodeUrl: env['DCC_NODE_URL'] ?? env['VITE_NODE_URL'] ?? '',
    chainId: env['DCC_CHAIN_ID'] ?? env['VITE_CHAIN_ID'] ?? '',
    lendingPoolAddress:
      env['LENDING_POOL_ADDRESS'] ?? env['VITE_LENDING_POOL_ADDRESS'] ?? '',
    oracleContractAddress:
      env['ORACLE_CONTRACT_ADDRESS'] ?? env['VITE_ORACLE_ADDRESS'] ?? '',
    indexerApiUrl: env['INDEXER_API_URL'] ?? env['VITE_INDEXER_API_URL'] ?? undefined,
  };

  return SdkConfigSchema.parse(raw);
}
