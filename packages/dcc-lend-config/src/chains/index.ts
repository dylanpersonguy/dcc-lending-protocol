/**
 * DCC Lending Protocol — Chain Config Loader
 */

import type { ChainConfig } from '../schemas.js';
import { ChainConfigSchema } from '../schemas.js';
import { mainnetChainConfig } from './mainnet.js';
import { testnetChainConfig } from './testnet.js';

const chains: Record<string, ChainConfig> = {
  testnet: testnetChainConfig,
  mainnet: mainnetChainConfig,
};

/**
 * Get chain configuration by name.
 * Validates with Zod at load time.
 *
 * @throws {ZodError} if config is invalid
 */
export function getChainConfig(chainName: string): ChainConfig {
  const config = chains[chainName];
  if (!config) {
    throw new Error(
      `Unknown chain: "${chainName}". Available: ${Object.keys(chains).join(', ')}`,
    );
  }
  return ChainConfigSchema.parse(config);
}

export { testnetChainConfig, mainnetChainConfig };
