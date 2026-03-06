/**
 * DCC Lending Protocol — Transaction Builders
 *
 * Build DecentralChain InvokeScript transactions for protocol interactions.
 * These produce unsigned transaction objects ready for signing via the
 * DecentralChain signer stack.
 *
 * SECURITY: All builders validate inputs before constructing transactions.
 * Invalid parameters throw rather than producing malformed transactions.
 */

import type {
  DepositParams,
  WithdrawParams,
  BorrowParams,
  RepayParams,
  LiquidateParams,
} from '../types/index.js';

/**
 * DecentralChain InvokeScript transaction structure.
 * Compatible with the @decentralchain/transactions library.
 */
export interface InvokeScriptTx {
  type: 16; // InvokeScript transaction type
  version: 2;
  senderPublicKey: string;
  dApp: string;
  call: {
    function: string;
    args: Array<{
      type: 'string' | 'integer' | 'boolean' | 'binary';
      value: string | number | boolean;
    }>;
  };
  payment: Array<{
    amount: number;
    assetId: string | null;
  }>;
  fee: number;
  feeAssetId: null;
  chainId: number;
  timestamp?: number;
}

const DEFAULT_FEE = 500_000; // 0.005 DCC

/**
 * Convert a chain ID character to its numeric code.
 */
function chainIdToNumber(chainId: string): number {
  return chainId.charCodeAt(0);
}

/**
 * Convert asset ID to the format expected by transaction payment.
 * "DCC" or "WAVES" → null (native asset)
 * Other → asset ID string
 */
function normalizeAssetId(assetId: string): string | null {
  if (assetId === 'DCC' || assetId === 'WAVES' || assetId === '') {
    return null;
  }
  return assetId;
}

// ─── Deposit ───────────────────────────────────────────────

/**
 * Build a deposit (supply collateral) transaction.
 *
 * Calls: deposit(marketId: String)
 * Payment: collateral asset amount
 */
export function buildDepositTx(params: DepositParams): InvokeScriptTx {
  if (params.amount <= 0n) {
    throw new Error('buildDepositTx: amount must be > 0');
  }
  if (!params.marketId) {
    throw new Error('buildDepositTx: marketId is required');
  }

  return {
    type: 16,
    version: 2,
    senderPublicKey: params.senderPublicKey,
    dApp: params.contractAddress,
    call: {
      function: 'deposit',
      args: [{ type: 'string', value: params.marketId }],
    },
    payment: [
      {
        amount: Number(params.amount),
        assetId: normalizeAssetId(params.assetId),
      },
    ],
    fee: DEFAULT_FEE,
    feeAssetId: null,
    chainId: chainIdToNumber(params.chainId),
    ...(params.timestamp ? { timestamp: params.timestamp } : {}),
  };
}

// ─── Withdraw ──────────────────────────────────────────────

/**
 * Build a withdraw collateral transaction.
 *
 * Calls: withdraw(marketId: String, amount: Int)
 * No payment attached.
 */
export function buildWithdrawTx(params: WithdrawParams): InvokeScriptTx {
  if (params.amount <= 0n) {
    throw new Error('buildWithdrawTx: amount must be > 0');
  }

  return {
    type: 16,
    version: 2,
    senderPublicKey: params.senderPublicKey,
    dApp: params.contractAddress,
    call: {
      function: 'withdraw',
      args: [
        { type: 'string', value: params.marketId },
        { type: 'integer', value: Number(params.amount) },
      ],
    },
    payment: [],
    fee: DEFAULT_FEE,
    feeAssetId: null,
    chainId: chainIdToNumber(params.chainId),
    ...(params.timestamp ? { timestamp: params.timestamp } : {}),
  };
}

// ─── Borrow ────────────────────────────────────────────────

/**
 * Build a borrow transaction.
 *
 * Calls: borrow(marketId: String, amount: Int)
 * No payment attached.
 */
export function buildBorrowTx(params: BorrowParams): InvokeScriptTx {
  if (params.amount <= 0n) {
    throw new Error('buildBorrowTx: amount must be > 0');
  }

  return {
    type: 16,
    version: 2,
    senderPublicKey: params.senderPublicKey,
    dApp: params.contractAddress,
    call: {
      function: 'borrow',
      args: [
        { type: 'string', value: params.marketId },
        { type: 'integer', value: Number(params.amount) },
      ],
    },
    payment: [],
    fee: DEFAULT_FEE,
    feeAssetId: null,
    chainId: chainIdToNumber(params.chainId),
    ...(params.timestamp ? { timestamp: params.timestamp } : {}),
  };
}

// ─── Repay ─────────────────────────────────────────────────

/**
 * Build a repay transaction.
 *
 * Calls: repay(marketId: String)
 * Payment: borrow asset amount
 */
export function buildRepayTx(params: RepayParams): InvokeScriptTx {
  if (params.amount <= 0n) {
    throw new Error('buildRepayTx: amount must be > 0');
  }

  return {
    type: 16,
    version: 2,
    senderPublicKey: params.senderPublicKey,
    dApp: params.contractAddress,
    call: {
      function: 'repay',
      args: [{ type: 'string', value: params.marketId }],
    },
    payment: [
      {
        amount: Number(params.amount),
        assetId: normalizeAssetId(params.assetId),
      },
    ],
    fee: DEFAULT_FEE,
    feeAssetId: null,
    chainId: chainIdToNumber(params.chainId),
    ...(params.timestamp ? { timestamp: params.timestamp } : {}),
  };
}

// ─── Liquidate ─────────────────────────────────────────────

/**
 * Build a liquidation transaction.
 *
 * Calls: liquidate(marketId: String, borrowerAddress: String)
 * Payment: borrow asset amount (debt to repay)
 */
export function buildLiquidateTx(params: LiquidateParams): InvokeScriptTx {
  if (params.repayAmount <= 0n) {
    throw new Error('buildLiquidateTx: repayAmount must be > 0');
  }
  if (!params.borrowerAddress) {
    throw new Error('buildLiquidateTx: borrowerAddress is required');
  }

  return {
    type: 16,
    version: 2,
    senderPublicKey: params.senderPublicKey,
    dApp: params.contractAddress,
    call: {
      function: 'liquidate',
      args: [
        { type: 'string', value: params.marketId },
        { type: 'string', value: params.borrowerAddress },
      ],
    },
    payment: [
      {
        amount: Number(params.repayAmount),
        assetId: normalizeAssetId(params.assetId),
      },
    ],
    fee: DEFAULT_FEE,
    feeAssetId: null,
    chainId: chainIdToNumber(params.chainId),
    ...(params.timestamp ? { timestamp: params.timestamp } : {}),
  };
}
