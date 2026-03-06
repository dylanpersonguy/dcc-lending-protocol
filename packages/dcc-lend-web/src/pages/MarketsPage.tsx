/**
 * DCC Lend Web — Markets List Page
 */

import React from 'react';
import { useMarkets } from '../hooks/useQueries.js';
import { MarketCard } from '../components/market/MarketCard.js';
import { PageLoader } from '../components/common/Spinner.js';

export function MarketsPage() {
  const { data: markets, isLoading, error } = useMarkets();

  if (isLoading) return <PageLoader />;
  if (error) {
    return (
      <div className="card text-center py-12">
        <p className="text-accent-red">Failed to load markets: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Markets</h1>
        <p className="text-slate-400 mt-1">All available lending markets</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {markets?.map((m) => <MarketCard key={m.id} market={m} />)}
      </div>

      {(!markets || markets.length === 0) && (
        <div className="card text-center py-12">
          <p className="text-slate-400">No markets available</p>
        </div>
      )}
    </div>
  );
}
