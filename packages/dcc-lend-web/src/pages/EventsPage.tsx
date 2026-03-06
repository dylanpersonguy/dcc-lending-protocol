/**
 * DCC Lend Web — Events Page
 */

import React, { useState } from 'react';
import { useEvents } from '../hooks/useQueries.js';
import { PageLoader } from '../components/common/Spinner.js';

const EVENT_TYPES = [
  'all',
  'deposit',
  'withdraw',
  'borrow',
  'repay',
  'liquidation',
  'price_update',
  'accrual',
] as const;

export function EventsPage() {
  const [eventType, setEventType] = useState<string>('all');
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useEvents({
    eventType: eventType === 'all' ? undefined : eventType,
    page,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Events</h1>
        <p className="text-slate-400 mt-1">Protocol event history</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {EVENT_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => {
              setEventType(type);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              eventType === type
                ? 'bg-dcc-600 text-white'
                : 'bg-surface-light text-slate-400 hover:text-white'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Events Table */}
      {isLoading && <PageLoader />}
      {error && (
        <div className="card text-center py-8">
          <p className="text-accent-red">Error loading events</p>
        </div>
      )}

      {data && (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="py-3 px-4 text-sm font-medium text-slate-400">Type</th>
                  <th className="py-3 px-4 text-sm font-medium text-slate-400">Market</th>
                  <th className="py-3 px-4 text-sm font-medium text-slate-400">User</th>
                  <th className="py-3 px-4 text-sm font-medium text-slate-400 text-right">
                    Amount
                  </th>
                  <th className="py-3 px-4 text-sm font-medium text-slate-400">Tx</th>
                  <th className="py-3 px-4 text-sm font-medium text-slate-400">Block</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((evt) => (
                  <tr
                    key={evt.id}
                    className="border-b border-slate-800 hover:bg-surface-light/50 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <span className="badge-blue">{evt.eventType}</span>
                    </td>
                    <td className="py-3 px-4 text-sm text-white">{evt.marketId}</td>
                    <td className="py-3 px-4 font-mono text-sm text-slate-300">
                      {evt.userAddress.slice(0, 8)}...
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-sm text-white">
                      {evt.amount}
                    </td>
                    <td className="py-3 px-4 font-mono text-sm text-slate-400">
                      {evt.txId.slice(0, 8)}...
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-400">{evt.blockHeight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">
              Showing {data.data.length} of {data.total} events
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary text-sm"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={!data.hasMore}
                className="btn-secondary text-sm"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
