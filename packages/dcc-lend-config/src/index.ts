/**
 * DCC Lending Protocol — Config Package Entry Point
 */

// Constants
export * from './constants.js';

// Schemas & Types
export * from './schemas.js';

// State Keys
export * from './keys.js';

// Chain Configs
export { getChainConfig, testnetChainConfig, mainnetChainConfig } from './chains/index.js';

// Market Configs
export {
  DCC_USDN_MARKET,
  BTC_USDN_MARKET,
  ETH_USDN_MARKET,
  ALL_MARKETS,
} from './markets/index.js';

// Addresses
export { getAddresses, testnetAddresses, mainnetAddresses } from './addresses/index.js';

// Risk Bounds
export { RISK_BOUNDS, validateRiskParam, validateLtvThresholdRelation } from './risk/bounds.js';
