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
      <div className="flex items-center justify-between animate-fade-in-up">
        <div className="flex items-center gap-4">
          <div
            className="icon-box"
            style={{
              background: 'rgba(124, 92, 252, 0.1)',
              border: '1px solid rgba(124, 92, 252, 0.15)',
              width: 52, height: 52, fontSize: '1.5rem',
              borderRadius: 16,
            }}
          >
            🏦
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">{market.id}</h1>
            <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>
              <span className="font-mono text-xs">{market.collateralAsset.slice(0, 12)}…</span>
              <span className="mx-2" style={{ color: 'rgba(255,255,255,0.15)' }}>/</span>
              <span className="font-mono text-xs">{market.borrowAsset.slice(0, 12)}…</span>
            </p>
          </div>
        </div>
        {market.paused ? (
          <span className="badge-red text-sm px-4 py-1.5"><span className="badge-dot badge-dot-red" />Paused</span>
        ) : (
          <span className="badge-green text-sm px-4 py-1.5"><span className="badge-dot badge-dot-green" />Active</span>
        )}
      </div>

      {/* Utilization bar */}
      <div className="card card-elevated animate-fade-in-up-1">
        <div className="flex items-center justify-between mb-3">
          <span className="stat-label">Utilization Rate</span>
          <span className="text-lg font-bold gradient-text font-mono">{(utilization / 100).toFixed(1)}%</span>
        </div>
        <div className="util-bar" style={{ height: 8 }}>
          <div className="util-bar-fill" style={{ width: `${Math.min(utilization / 100, 100)}%` }} />
        </div>
        <div className="flex justify-between mt-2">
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>0%</span>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>100%</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="animate-fade-in-up-1">
          <StatCard
            label="Total Supplied"
            value={formatBignum(market.totalSupplied, market.collateralDecimals)}
            icon="🏦"
          />
        </div>
        <div className="animate-fade-in-up-2">
          <StatCard
            label="Total Borrowed"
            value={formatBignum(market.totalBorrowed, market.borrowDecimals)}
            icon="💰"
          />
        </div>
        <div className="animate-fade-in-up-3">
          <StatCard
            label="Total Reserves"
            value={formatBignum(market.totalReserves, market.borrowDecimals)}
            icon="🔒"
          />
        </div>
        <div className="animate-fade-in-up-4">
          <StatCard
            label="Utilization"
            value={formatBps(utilization)}
            icon="📊"
          />
        </div>
      </div>

      {/* Risk Parameters */}
      <div className="card card-accent animate-fade-in-up-3" style={{ overflow: 'hidden' }}>
        <div className="section-header">
          <h2 className="text-lg font-semibold text-white">Risk Parameters</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 mt-4">
          {[
            { label: 'Collateral Factor', value: formatBps(market.collateralFactorBps) },
            { label: 'Liq. Threshold', value: formatBps(market.liquidationThresholdBps) },
            { label: 'Liq. Bonus', value: formatBps(market.liquidationBonusBps) },
            { label: 'Close Factor', value: formatBps(market.closeFactorBps) },
            { label: 'Reserve Factor', value: formatBps(market.reserveFactorBps) },
          ].map((param) => (
            <div key={param.label} className="space-y-1.5">
              <p className="stat-label">{param.label}</p>
              <p className="stat-value-sm">{param.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
