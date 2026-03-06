/**
 * DCC Lend Web — Portfolio Page
 */

import React, { useState } from 'react';
import { useUserPositions } from '../hooks/useQueries.js';
import { PositionTable } from '../components/position/PositionTable.js';
import { PageLoader } from '../components/common/Spinner.js';

export function PortfolioPage() {
  const [address, setAddress] = useState('');
  const [searchAddress, setSearchAddress] = useState('');
  const { data: positions, isLoading, error } = useUserPositions(searchAddress);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchAddress(address.trim());
  };

  return (
    <div className="space-y-8">
      <div className="animate-fade-in-up">
        <h1 className="text-4xl sm:text-5xl font-bold gradient-text-animated tracking-tight">Portfolio</h1>
        <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.4)' }}>View positions by wallet address</p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3 animate-fade-in-up-2">
        <div className="relative flex-1">
          <div
            className="absolute left-4 top-1/2 -translate-y-1/2 text-sm"
            style={{ color: 'rgba(255,255,255,0.2)' }}
          >
            🔍
          </div>
          <input
            type="text"
            placeholder="Enter wallet address…"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="input-field pl-10"
          />
        </div>
        <button type="submit" className="btn-primary">
          Search
        </button>
      </form>

      {/* Results */}
      {isLoading && <PageLoader />}
      {error && (
        <div className="card empty-state">
          <p style={{ color: '#f87171' }}>Error: {error.message}</p>
        </div>
      )}
      {searchAddress && !isLoading && (
        <div className="animate-fade-in-scale">
          <div className="section-header">
            <h2 className="text-lg font-semibold text-white">
              Positions for{' '}
              <span className="font-mono gradient-text text-base">
                {searchAddress.slice(0, 12)}…{searchAddress.slice(-4)}
              </span>
            </h2>
          </div>
          <PositionTable positions={positions ?? []} />
        </div>
      )}

      {!searchAddress && (
        <div className="card empty-state animate-fade-in-up-3">
          <div
            className="icon-box mx-auto mb-4"
            style={{
              width: 56, height: 56, fontSize: '1.5rem',
              background: 'rgba(124, 92, 252, 0.08)',
              borderRadius: 16,
            }}
          >
            🔍
          </div>
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>
            Enter a wallet address to view portfolio positions
          </p>
        </div>
      )}
    </div>
  );
}
