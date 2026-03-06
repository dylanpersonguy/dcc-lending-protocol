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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Portfolio</h1>
        <p className="text-slate-400 mt-1">View positions by wallet address</p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3">
        <input
          type="text"
          placeholder="Enter wallet address..."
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
        <div className="card text-center py-8">
          <p className="text-accent-red">Error: {error.message}</p>
        </div>
      )}
      {searchAddress && !isLoading && (
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">
            Positions for{' '}
            <span className="font-mono text-dcc-400">
              {searchAddress.slice(0, 12)}...{searchAddress.slice(-4)}
            </span>
          </h2>
          <PositionTable positions={positions ?? []} />
        </div>
      )}
    </div>
  );
}
