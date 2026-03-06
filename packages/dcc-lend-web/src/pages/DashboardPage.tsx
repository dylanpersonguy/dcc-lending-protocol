/**
 * DCC Lend Web — Dashboard Page
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useMarkets, useStats, useOraclePrices } from '../hooks/useQueries.js';
import { StatCard } from '../components/common/StatCard.js';
import { MarketCard } from '../components/market/MarketCard.js';
import { PageLoader } from '../components/common/Spinner.js';

function formatUsd(raw: string, decimals = 8): string {
  const n = BigInt(raw);
  const d = 10n ** BigInt(decimals);
  const whole = n / d;
  if (whole >= 1_000_000n) return `$${(Number(whole) / 1_000_000).toFixed(2)}M`;
  if (whole >= 1_000n) return `$${(Number(whole) / 1_000).toFixed(1)}K`;
  return `$${whole.toLocaleString()}`;
}

export function DashboardPage() {
  const { data: markets, isLoading: marketsLoading } = useMarkets();
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: prices } = useOraclePrices();

  if (marketsLoading || statsLoading) return <PageLoader />;

  return (
    <div className="space-y-10">
      {/* Hero */}
      <div className="animate-fade-in-up">
        <h1 className="text-4xl sm:text-5xl font-bold gradient-text leading-tight">
          Dashboard
        </h1>
        <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
          Real-time overview of the DCC Lending Protocol
        </p>
      </div>

      {/* Protocol Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="animate-fade-in-up">
          <StatCard label="Total Markets" value={String(stats?.totalMarkets ?? 0)} icon="🏦" />
        </div>
        <div className="animate-fade-in-up-1">
          <StatCard label="Active Markets" value={String(stats?.activeMarkets ?? 0)} icon="🟢" />
        </div>
        <div className="animate-fade-in-up-2">
          <StatCard label="Total Supplied" value={formatUsd(stats?.totalSupplied ?? '0')} icon="💎" />
        </div>
        <div className="animate-fade-in-up-3">
          <StatCard label="Total Borrowed" value={formatUsd(stats?.totalBorrowed ?? '0')} icon="💰" />
        </div>
      </div>

      {/* Oracle Prices */}
      {prices && prices.length > 0 && (
        <div className="card animate-fade-in-up-2" style={{ overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              top: 0, left: 0, right: 0,
              height: '3px',
              borderRadius: '16px 16px 0 0',
              background: 'linear-gradient(90deg, #7c5cfc, #6d9fff, #5cefd6)',
            }}
          />
          <h2 className="text-lg font-semibold text-white mb-4">📈 Oracle Price Feeds</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {prices.map((p) => {
              const priceVal = (Number(p.price) / 10 ** p.decimals).toFixed(2);
              const name = p.assetId.includes('DCC') ? 'DCC' :
                           p.assetId.includes('BTC') ? 'BTC' :
                           p.assetId.includes('ETH') ? 'ETH' :
                           p.assetId.includes('USDN') ? 'USDN' :
                           p.assetId.slice(0, 6);
              return (
                <div
                  key={p.assetId}
                  className="flex items-center justify-between p-3 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="icon-box"
                      style={{
                        background: 'rgba(124, 92, 252, 0.12)',
                        width: 36, height: 36, fontSize: '0.875rem',
                      }}
                    >
                      📊
                    </div>
                    <span className="text-sm font-semibold text-white">{name}</span>
                  </div>
                  <span className="stat-value-sm">${priceVal}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Demo Mode Notice */}
      <div
        className="animate-fade-in-up-3 rounded-xl p-4 flex items-start gap-3"
        style={{
          background: 'rgba(59, 130, 246, 0.1)',
          border: '1px solid rgba(59, 130, 246, 0.2)',
        }}
      >
        <span className="text-lg mt-0.5">⏳</span>
        <div>
          <p className="text-sm font-semibold" style={{ color: '#93c5fd' }}>Demo Mode</p>
          <p className="text-xs mt-0.5" style={{ color: 'rgba(147, 197, 253, 0.7)' }}>
            Running with seeded data. Connect to a DecentralChain node for live protocol data.
          </p>
        </div>
      </div>

      {/* Markets Grid */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-white">Markets</h2>
          <Link
            to="/markets"
            className="text-sm font-medium transition-colors"
            style={{ color: '#a78bfa' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#c4b5fd')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#a78bfa')}
          >
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {markets?.slice(0, 6).map((m, i) => <MarketCard key={m.id} market={m} index={i} />)}
        </div>
        {(!markets || markets.length === 0) && (
          <div className="card text-center py-16">
            <p style={{ color: 'rgba(255,255,255,0.4)' }}>No markets found. Make sure the indexer is running.</p>
          </div>
        )}
      </div>
    </div>
  );
}
