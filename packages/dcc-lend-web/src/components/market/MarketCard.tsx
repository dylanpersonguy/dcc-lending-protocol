/**
 * DCC Lend Web — Market Card Component
 */

import React from 'react';
import { Link } from 'react-router-dom';
import type { MarketData } from '../../types/index.js';

interface MarketCardProps {
  market: MarketData;
  index?: number;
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

const MARKET_ICONS: Record<string, string> = {
  DCC_USDN: '💎',
  BTC_USDN: '₿',
  ETH_USDN: 'Ξ',
};

const MARKET_COLORS: Record<string, string> = {
  DCC_USDN: 'rgba(124, 92, 252, 0.12)',
  BTC_USDN: 'rgba(247, 147, 26, 0.12)',
  ETH_USDN: 'rgba(98, 126, 234, 0.12)',
};

export function MarketCard({ market, index = 0 }: MarketCardProps) {
  const totalSupplied = formatBignum(market.totalSupplied, market.collateralDecimals);
  const totalBorrowed = formatBignum(market.totalBorrowed, market.borrowDecimals);
  const utilization =
    BigInt(market.totalSupplied) > 0n
      ? Number((BigInt(market.totalBorrowed) * 10000n) / BigInt(market.totalSupplied))
      : 0;
  const utilPct = (utilization / 100).toFixed(1);

  const delayClass = [
    'animate-fade-in-up',
    'animate-fade-in-up-1',
    'animate-fade-in-up-2',
    'animate-fade-in-up-3',
    'animate-fade-in-up-4',
    'animate-fade-in-up-5',
  ][Math.min(index, 5)];

  return (
    <Link
      to={`/markets/${market.id}`}
      className={`card-hover group block ${delayClass}`}
      style={{ overflow: 'hidden' }}
    >
      {/* Animated gradient accent bar */}
      <div
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0,
          height: '2px',
          borderRadius: '20px 20px 0 0',
          background: 'linear-gradient(90deg, #7c5cfc, #6d9fff, #5cefd6, #7c5cfc)',
          backgroundSize: '200% 100%',
          animation: 'gradientSlide 4s linear infinite',
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div
            className="icon-box group-hover:scale-110"
            style={{
              background: MARKET_COLORS[market.id] ?? 'rgba(124, 92, 252, 0.1)',
              border: '1px solid rgba(255,255,255,0.04)',
            }}
          >
            {MARKET_ICONS[market.id] ?? '🏦'}
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">{market.id}</h3>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
              {market.collateralAsset.slice(0, 6)}… / {market.borrowAsset.slice(0, 6)}…
            </p>
          </div>
        </div>
        {market.paused ? (
          <span className="badge-red"><span className="badge-dot badge-dot-red" />Paused</span>
        ) : (
          <span className="badge-green"><span className="badge-dot badge-dot-green" />Active</span>
        )}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 mb-5">
        <div>
          <p className="stat-label mb-1">Supplied</p>
          <p className="stat-value-sm">{totalSupplied}</p>
        </div>
        <div>
          <p className="stat-label mb-1">Borrowed</p>
          <p className="stat-value-sm">{totalBorrowed}</p>
        </div>
      </div>

      {/* Utilization bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="stat-label">Utilization</span>
          <span className="text-xs font-bold" style={{ color: '#a78bfa' }}>{utilPct}%</span>
        </div>
        <div className="util-bar">
          <div className="util-bar-fill" style={{ width: `${Math.min(utilization / 100, 100)}%` }} />
        </div>
      </div>

      {/* Bottom row */}
      <div
        className="flex items-center justify-between pt-4"
        style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}
      >
        <span className="badge-purple">LT {formatBps(market.liquidationThresholdBps)}</span>
        <span
          className="text-xs font-medium transition-all duration-300 group-hover:translate-x-1"
          style={{ color: 'rgba(255,255,255,0.25)' }}
        >
          View details →
        </span>
      </div>
    </Link>
  );
}
