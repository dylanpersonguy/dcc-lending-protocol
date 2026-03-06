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
      <div className="card empty-state">
        <p>No positions found</p>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <table className="w-full text-left">
        <thead>
          <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <th className="table-header">User</th>
            <th className="table-header">Market</th>
            <th className="table-header text-right">Supplied</th>
            <th className="table-header text-right">Borrow Shares</th>
            <th className="table-header text-center">Collateral</th>
          </tr>
        </thead>
        <tbody>
          {positions.map((pos, i) => (
            <tr
              key={`${pos.marketId}-${pos.userAddress}`}
              className="table-row"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <td className="py-4 px-5 font-mono text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-6 h-6 rounded-md flex items-center justify-center text-xs"
                    style={{ background: 'rgba(124, 92, 252, 0.08)', color: 'rgba(255,255,255,0.4)' }}
                  >
                    {pos.userAddress.slice(0, 2)}
                  </span>
                  {pos.userAddress.slice(0, 8)}…{pos.userAddress.slice(-4)}
                </span>
              </td>
              <td className="py-4 px-5 text-sm text-white font-medium">{pos.marketId}</td>
              <td className="py-4 px-5 text-sm text-white text-right font-mono">
                {formatBignum(pos.supplied, decimals)}
              </td>
              <td className="py-4 px-5 text-sm text-white text-right font-mono">
                {formatBignum(pos.borrowShares, decimals)}
              </td>
              <td className="py-4 px-5 text-center">
                {pos.collateralEnabled ? (
                  <span className="badge-green"><span className="badge-dot badge-dot-green" />Yes</span>
                ) : (
                  <span className="badge-red"><span className="badge-dot badge-dot-red" />No</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
