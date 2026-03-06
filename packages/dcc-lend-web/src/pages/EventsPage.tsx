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

const EVENT_BADGE: Record<string, string> = {
  deposit: 'badge-green',
  withdraw: 'badge-yellow',
  borrow: 'badge-purple',
  repay: 'badge-blue',
  liquidation: 'badge-red',
  price_update: 'badge-blue',
  accrual: 'badge-purple',
};

export function EventsPage() {
  const [eventType, setEventType] = useState<string>('all');
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useEvents({
    eventType: eventType === 'all' ? undefined : eventType,
    page,
  });

  return (
    <div className="space-y-8">
      <div className="animate-fade-in-up">
        <h1 className="text-4xl sm:text-5xl font-bold gradient-text">Events</h1>
        <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.5)' }}>Protocol event history</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 animate-fade-in-up-2">
        {EVENT_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => {
              setEventType(type);
              setPage(1);
            }}
            style={eventType === type
              ? { background: 'rgba(124,92,252,0.2)', border: '1px solid rgba(124,92,252,0.4)', color: '#a78bfa' }
              : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)' }
            }
            className="px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all hover:text-white"
          >
            {type}
          </button>
        ))}
      </div>

      {/* Events Table */}
      {isLoading && <PageLoader />}
      {error && (
        <div className="card text-center py-16">
          <p style={{ color: '#f87171' }}>Error loading events</p>
        </div>
      )}

      {data && (
        <>
          <div className="card animate-fade-in-up-3" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="w-full text-left">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <th className="table-header">Type</th>
                  <th className="table-header">Market</th>
                  <th className="table-header">User</th>
                  <th className="table-header text-right">Amount</th>
                  <th className="table-header">Tx</th>
                  <th className="table-header">Block</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((evt) => (
                  <tr key={evt.id} className="table-row">
                    <td className="py-3 px-4">
                      <span className={EVENT_BADGE[evt.eventType] ?? 'badge-blue'}>{evt.eventType}</span>
                    </td>
                    <td className="py-3 px-4 text-sm text-white font-medium">{evt.marketId}</td>
                    <td className="py-3 px-4 font-mono text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>
                      {evt.userAddress.slice(0, 8)}…
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-sm text-white">
                      {evt.amount}
                    </td>
                    <td className="py-3 px-4 font-mono text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>
                      {evt.txId.slice(0, 8)}…
                    </td>
                    <td className="py-3 px-4 text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>{evt.blockHeight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between animate-fade-in-up-4">
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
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
