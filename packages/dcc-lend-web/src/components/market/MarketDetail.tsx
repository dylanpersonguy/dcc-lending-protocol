/**
 * DCC Lend Web — Market Detail Component
 */

import React from 'react';
import type { MarketData } from '../../types/index.js';
import { StatCard } from '../common/StatCard.js';

interface MarketDetailProps {
  market: MarketData;
}

function formatBignum(val: string, decimals: number): string {
  const n = BigInt(val);
  const divisor = 10n ** BigInt(decimals);
  const whole = n / divisor;
  const frac = n % divisor;
  const fracStr = frac.toString().padStart(decimals, '0').slice(0, 4);
  return `${whole.toLocaleString()}.${fracStr}`;
}

function formatBps(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}

export function MarketDetail({ market }: MarketDetailProps) {
  const utilization =
    BigInt(market.totalSupplied) > 0n
      ? Number((BigInt(market.totalBorrowed) * 10000n) / BigInt(market.totalSupplied))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{market.id}</h1>
          <p className="text-slate-400 mt-1">
            Collateral: {market.collateralAsset} &middot; Borrow: {market.borrowAsset}
          </p>
        </div>
        {market.paused ? (
          <span className="badge-red text-base px-3 py-1">Paused</span>
        ) : (
          <span className="badge-green text-base px-3 py-1">Active</span>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Supplied"
          value={formatBignum(market.totalSupplied, market.collateralDecimals)}
        />
        <StatCard
          label="Total Borrowed"
          value={formatBignum(market.totalBorrowed, market.borrowDecimals)}
        />
        <StatCard label="Total Reserves" value={formatBignum(market.totalReserves, market.borrowDecimals)} />
        <StatCard label="Utilization" value={formatBps(utilization)} />
      </div>

      {/* Risk Parameters */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white mb-4">Risk Parameters</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div>
            <p className="stat-label">Collateral Factor</p>
            <p className="text-white font-semibold">{formatBps(market.collateralFactorBps)}</p>
          </div>
          <div>
            <p className="stat-label">Liq. Threshold</p>
            <p className="text-white font-semibold">{formatBps(market.liquidationThresholdBps)}</p>
          </div>
          <div>
            <p className="stat-label">Liq. Bonus</p>
            <p className="text-white font-semibold">{formatBps(market.liquidationBonusBps)}</p>
          </div>
          <div>
            <p className="stat-label">Close Factor</p>
            <p className="text-white font-semibold">{formatBps(market.closeFactorBps)}</p>
          </div>
          <div>
            <p className="stat-label">Reserve Factor</p>
            <p className="text-white font-semibold">{formatBps(market.reserveFactorBps)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
