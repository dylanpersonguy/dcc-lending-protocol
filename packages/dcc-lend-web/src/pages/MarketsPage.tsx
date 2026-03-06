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
      <div className="card text-center py-16">
        <p style={{ color: '#f87171' }}>Failed to load markets: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="animate-fade-in-up">
        <h1 className="text-4xl sm:text-5xl font-bold gradient-text">Markets</h1>
        <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.5)' }}>All available lending markets</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {markets?.map((m, i) => <MarketCard key={m.id} market={m} index={i} />)}
      </div>

      {(!markets || markets.length === 0) && (
        <div className="card text-center py-16">
          <p style={{ color: 'rgba(255,255,255,0.4)' }}>No markets available</p>
        </div>
      )}
    </div>
  );
}
