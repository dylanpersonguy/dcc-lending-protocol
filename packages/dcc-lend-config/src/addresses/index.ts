/**
 * DCC Lending Protocol — Address Maps
 *
 * Contract addresses per environment.
 * These are populated after deployment.
 */

import type { AddressMap } from '../schemas.js';

/**
 * Testnet addresses — updated after each testnet deployment.
 * Empty strings indicate "not yet deployed".
 */
export const testnetAddresses: AddressMap = {
  lendingPool: '',
  oracleContract: '',
  treasury: '',
};

/**
 * Mainnet addresses — updated after mainnet deployment.
 * DO NOT deploy to mainnet without audit completion.
 */
export const mainnetAddresses: AddressMap = {
  lendingPool: '',
  oracleContract: '',
  treasury: '',
};

export function getAddresses(chainName: string): AddressMap {
  switch (chainName) {
    case 'testnet':
      return testnetAddresses;
    case 'mainnet':
      return mainnetAddresses;
    default:
      throw new Error(`Unknown chain for addresses: "${chainName}"`);
  }
}
