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
        <h1 className="text-4xl sm:text-5xl font-bold gradient-text">Portfolio</h1>
        <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.5)' }}>View positions by wallet address</p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3 animate-fade-in-up-2">
        <input
          type="text"
          placeholder="Enter wallet address…"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="input-field flex-1"
        />
        <button type="submit" className="btn-primary">
          Search
        </button>
      </form>

      {/* Results */}
      {isLoading && <PageLoader />}
      {error && (
        <div className="card text-center py-16">
          <p style={{ color: '#f87171' }}>Error: {error.message}</p>
        </div>
      )}
      {searchAddress && !isLoading && (
        <div className="animate-fade-in-up-3">
          <h2 className="text-lg font-semibold text-white mb-4">
            Positions for{' '}
            <span className="font-mono gradient-text">
              {searchAddress.slice(0, 12)}…{searchAddress.slice(-4)}
            </span>
          </h2>
          <PositionTable positions={positions ?? []} />
        </div>
      )}
    </div>
  );
}
