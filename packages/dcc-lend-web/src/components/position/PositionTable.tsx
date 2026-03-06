/**
 * DCC Lend Web — Position Table Component
 */

import React from 'react';
import type { PositionData } from '../../types/index.js';

interface PositionTableProps {
  positions: PositionData[];
  decimals?: number;
}

function formatBignum(val: string, decimals: number): string {
  const n = BigInt(val);
  if (n === 0n) return '0';
  const divisor = 10n ** BigInt(decimals);
  const whole = n / divisor;
  const frac = n % divisor;
  const fracStr = frac.toString().padStart(decimals, '0').slice(0, 4);
  return `${whole.toLocaleString()}.${fracStr}`;
}

export function PositionTable({ positions, decimals = 8 }: PositionTableProps) {
  if (positions.length === 0) {
    return (
      <div className="card text-center py-12">
        <p className="text-slate-400">No positions found</p>
      </div>
    );
  }

  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-slate-700">
            <th className="py-3 px-4 text-sm font-medium text-slate-400">User</th>
            <th className="py-3 px-4 text-sm font-medium text-slate-400">Market</th>
            <th className="py-3 px-4 text-sm font-medium text-slate-400 text-right">Supplied</th>
            <th className="py-3 px-4 text-sm font-medium text-slate-400 text-right">
              Borrow Shares
            </th>
            <th className="py-3 px-4 text-sm font-medium text-slate-400 text-center">
              Collateral
            </th>
          </tr>
        </thead>
        <tbody>
          {positions.map((pos) => (
            <tr
              key={`${pos.marketId}-${pos.userAddress}`}
              className="border-b border-slate-800 hover:bg-surface-light/50 transition-colors"
            >
              <td className="py-3 px-4 font-mono text-sm text-slate-300">
                {pos.userAddress.slice(0, 8)}...{pos.userAddress.slice(-4)}
              </td>
              <td className="py-3 px-4 text-sm text-white">{pos.marketId}</td>
              <td className="py-3 px-4 text-sm text-white text-right font-mono">
                {formatBignum(pos.supplied, decimals)}
              </td>
              <td className="py-3 px-4 text-sm text-white text-right font-mono">
                {formatBignum(pos.borrowShares, decimals)}
              </td>
              <td className="py-3 px-4 text-center">
                {pos.collateralEnabled ? (
                  <span className="badge-green">Yes</span>
                ) : (
                  <span className="badge-red">No</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
