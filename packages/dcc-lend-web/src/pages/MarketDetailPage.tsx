/**
 * DCC Lend Web — Market Detail Page
 */

import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMarket, useMarketPositions, useEvents } from '../hooks/useQueries.js';
import { MarketDetail } from '../components/market/MarketDetail.js';
import { PositionTable } from '../components/position/PositionTable.js';
import { PageLoader } from '../components/common/Spinner.js';

const EVENT_BADGE: Record<string, string> = {
  deposit: 'badge-green',
  withdraw: 'badge-yellow',
  borrow: 'badge-purple',
  repay: 'badge-blue',
  liquidation: 'badge-red',
  price_update: 'badge-blue',
};

export function MarketDetailPage() {
  const { marketId } = useParams<{ marketId: string }>();
  const { data: market, isLoading: marketLoading } = useMarket(marketId ?? '');
  const { data: positionsData } = useMarketPositions(marketId ?? '');
  const { data: eventsData } = useEvents({ marketId, page: 1 });

  if (marketLoading) return <PageLoader />;
  if (!market) {
    return (
      <div className="card empty-state">
        <p>Market not found</p>
        <Link to="/markets" className="mt-4 inline-block btn-secondary text-sm">
          ← Back to markets
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav className="text-sm animate-fade-in-up flex items-center gap-2" style={{ color: 'rgba(255,255,255,0.3)' }}>
        <Link to="/markets" className="hover:text-white transition-colors duration-200">Markets</Link>
        <span style={{ color: 'rgba(255,255,255,0.15)' }}>/</span>
        <span className="text-white font-medium">{marketId}</span>
      </nav>

      {/* Market Detail */}
      <MarketDetail market={market} />

      {/* Positions */}
      <div className="animate-fade-in-up-4">
        <div className="section-header">
          <h2 className="text-xl font-semibold text-white">Positions</h2>
        </div>
        <PositionTable
          positions={positionsData?.data ?? []}
          decimals={market.collateralDecimals}
        />
        {positionsData && positionsData.total > positionsData.pageSize && (
          <p className="text-xs mt-3" style={{ color: 'rgba(255,255,255,0.3)' }}>
            Showing {positionsData.data.length} of {positionsData.total} positions
          </p>
        )}
      </div>

      {/* Recent Events */}
      <div className="animate-fade-in-up-5">
        <div className="section-header">
          <h2 className="text-xl font-semibold text-white">Recent Events</h2>
        </div>
        {eventsData && eventsData.data.length > 0 ? (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="w-full text-left">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <th className="table-header">Type</th>
                  <th className="table-header">User</th>
                  <th className="table-header text-right">Amount</th>
                  <th className="table-header">Block</th>
                </tr>
              </thead>
              <tbody>
                {eventsData.data.slice(0, 10).map((evt) => (
                  <tr key={evt.id} className="table-row">
                    <td className="py-3.5 px-5">
                      <span className={EVENT_BADGE[evt.eventType] ?? 'badge-blue'}>{evt.eventType}</span>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>
                      {evt.userAddress.slice(0, 8)}…
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono text-sm text-white">{evt.amount}</td>
                    <td className="py-3.5 px-5 text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>{evt.blockHeight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card empty-state">
            <p>No events yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
