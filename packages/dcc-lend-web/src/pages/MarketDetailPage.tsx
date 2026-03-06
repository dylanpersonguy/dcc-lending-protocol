/**
 * DCC Lend Web — Market Detail Page
 */

import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMarket, useMarketPositions, useEvents } from '../hooks/useQueries.js';
import { MarketDetail } from '../components/market/MarketDetail.js';
import { PositionTable } from '../components/position/PositionTable.js';
import { PageLoader } from '../components/common/Spinner.js';

export function MarketDetailPage() {
  const { marketId } = useParams<{ marketId: string }>();
  const { data: market, isLoading: marketLoading } = useMarket(marketId ?? '');
  const { data: positionsData } = useMarketPositions(marketId ?? '');
  const { data: eventsData } = useEvents({ marketId, page: 1 });

  if (marketLoading) return <PageLoader />;
  if (!market) {
    return (
      <div className="card text-center py-12">
        <p className="text-slate-400">Market not found</p>
        <Link to="/markets" className="text-dcc-400 mt-2 inline-block">
          &larr; Back to markets
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav className="text-sm text-slate-400">
        <Link to="/markets" className="hover:text-white transition-colors">
          Markets
        </Link>
        <span className="mx-2">/</span>
        <span className="text-white">{marketId}</span>
      </nav>

      {/* Market Detail */}
      <MarketDetail market={market} />

      {/* Positions */}
      <div>
        <h2 className="text-xl font-semibold text-white mb-4">Positions</h2>
        <PositionTable
          positions={positionsData?.data ?? []}
          decimals={market.collateralDecimals}
        />
        {positionsData && positionsData.total > positionsData.pageSize && (
          <p className="text-sm text-slate-400 mt-2">
            Showing {positionsData.data.length} of {positionsData.total} positions
          </p>
        )}
      </div>

      {/* Recent Events */}
      <div>
        <h2 className="text-xl font-semibold text-white mb-4">Recent Events</h2>
        {eventsData && eventsData.data.length > 0 ? (
          <div className="card overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="py-3 px-4 text-sm font-medium text-slate-400">Type</th>
                  <th className="py-3 px-4 text-sm font-medium text-slate-400">User</th>
                  <th className="py-3 px-4 text-sm font-medium text-slate-400 text-right">
                    Amount
                  </th>
                  <th className="py-3 px-4 text-sm font-medium text-slate-400">Block</th>
                </tr>
              </thead>
              <tbody>
                {eventsData.data.slice(0, 10).map((evt) => (
                  <tr
                    key={evt.id}
                    className="border-b border-slate-800 hover:bg-surface-light/50"
                  >
                    <td className="py-3 px-4">
                      <span className="badge-blue">{evt.eventType}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-sm text-slate-300">
                      {evt.userAddress.slice(0, 8)}...
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-sm text-white">
                      {evt.amount}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-400">{evt.blockHeight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card text-center py-8">
            <p className="text-slate-400">No events yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
