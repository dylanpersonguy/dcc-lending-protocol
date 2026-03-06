/**
 * DCC Lend Web — Dashboard Page
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useMarkets, useStats, useOraclePrices } from '../hooks/useQueries.js';
import { StatCard } from '../components/common/StatCard.js';
import { MarketCard } from '../components/market/MarketCard.js';
import { PageLoader } from '../components/common/Spinner.js';

export function DashboardPage() {
  const { data: markets, isLoading: marketsLoading } = useMarkets();
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: prices } = useOraclePrices();

  if (marketsLoading || statsLoading) return <PageLoader />;

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div>
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 mt-1">Overview of DCC Lending Protocol</p>
      </div>

      {/* Protocol Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Markets" value={String(stats?.totalMarkets ?? 0)} />
        <StatCard label="Active Markets" value={String(stats?.activeMarkets ?? 0)} />
        <StatCard label="Total Supplied" value={stats?.totalSupplied ?? '0'} />
        <StatCard label="Total Borrowed" value={stats?.totalBorrowed ?? '0'} />
      </div>

      {/* Oracle Prices */}
      {prices && prices.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">Oracle Prices</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {prices.map((p) => (
              <div key={p.assetId} className="flex items-center justify-between">
                <span className="text-sm text-slate-400 font-mono">
                  {p.assetId.slice(0, 8)}...
                </span>
                <span className="text-white font-semibold font-mono">
                  ${(Number(p.price) / 10 ** p.decimals).toFixed(4)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Markets Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Markets</h2>
          <Link to="/markets" className="text-dcc-400 text-sm hover:text-dcc-300 transition-colors">
            View all &rarr;
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {markets?.slice(0, 6).map((m) => <MarketCard key={m.id} market={m} />)}
        </div>
        {(!markets || markets.length === 0) && (
          <div className="card text-center py-12">
            <p className="text-slate-400">No markets found. Make sure the indexer is running.</p>
          </div>
        )}
      </div>
    </div>
  );
}
