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
      <div className="card text-center py-16">
        <p style={{ color: 'rgba(255,255,255,0.4)' }}>No positions found</p>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <table className="w-full text-left">
        <thead>
          <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <th className="table-header">User</th>
            <th className="table-header">Market</th>
            <th className="table-header text-right">Supplied</th>
            <th className="table-header text-right">Borrow Shares</th>
            <th className="table-header text-center">Collateral</th>
          </tr>
        </thead>
        <tbody>
          {positions.map((pos) => (
            <tr
              key={`${pos.marketId}-${pos.userAddress}`}
              className="table-row"
            >
              <td className="py-3.5 px-4 font-mono text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>
                {pos.userAddress.slice(0, 8)}…{pos.userAddress.slice(-4)}
              </td>
              <td className="py-3.5 px-4 text-sm text-white font-medium">{pos.marketId}</td>
              <td className="py-3.5 px-4 text-sm text-white text-right font-mono">
                {formatBignum(pos.supplied, decimals)}
              </td>
              <td className="py-3.5 px-4 text-sm text-white text-right font-mono">
                {formatBignum(pos.borrowShares, decimals)}
              </td>
              <td className="py-3.5 px-4 text-center">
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
