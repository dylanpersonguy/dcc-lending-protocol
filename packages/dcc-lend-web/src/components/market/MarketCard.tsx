/**
 * DCC Lend Web — Market Card Component
 */

import React from 'react';
import { Link } from 'react-router-dom';
import type { MarketData } from '../../types/index.js';

interface MarketCardProps {
  market: MarketData;
}

function formatBignum(val: string, decimals: number): string {
  const n = BigInt(val);
  const divisor = 10n ** BigInt(decimals);
  const whole = n / divisor;
  const frac = n % divisor;
  const fracStr = frac.toString().padStart(decimals, '0').slice(0, 2);
  return `${whole.toLocaleString()}.${fracStr}`;
}

function formatBps(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}

export function MarketCard({ market }: MarketCardProps) {
  const totalSupplied = formatBignum(market.totalSupplied, market.collateralDecimals);
  const totalBorrowed = formatBignum(market.totalBorrowed, market.borrowDecimals);
  const utilization =
    BigInt(market.totalSupplied) > 0n
      ? Number((BigInt(market.totalBorrowed) * 10000n) / BigInt(market.totalSupplied))
      : 0;

  return (
    <Link to={`/markets/${market.id}`} className="card hover:border-dcc-500/50 transition-colors">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">{market.id}</h3>
          <p className="text-sm text-slate-400">
            {market.collateralAsset.slice(0, 6)}... / {market.borrowAsset.slice(0, 6)}...
          </p>
        </div>
        {market.paused ? (
          <span className="badge-red">Paused</span>
        ) : (
          <span className="badge-green">Active</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="stat-label">Total Supplied</p>
          <p className="text-lg font-semibold text-white font-mono">{totalSupplied}</p>
        </div>
        <div>
          <p className="stat-label">Total Borrowed</p>
          <p className="text-lg font-semibold text-white font-mono">{totalBorrowed}</p>
        </div>
        <div>
          <p className="stat-label">Utilization</p>
          <p className="text-lg font-semibold text-white">{formatBps(utilization)}</p>
        </div>
        <div>
          <p className="stat-label">Liq. Threshold</p>
          <p className="text-lg font-semibold text-white">
            {formatBps(market.liquidationThresholdBps)}
          </p>
        </div>
      </div>
    </Link>
  );
}
