/**
 * DCC Lend Web — Header Component
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { clsx } from 'clsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard' },
  { to: '/markets', label: 'Markets' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/events', label: 'Events' },
];

export function Header() {
  const location = useLocation();

  return (
    <header className="border-b border-slate-800 bg-surface/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-dcc-500 to-dcc-700 flex items-center justify-center">
              <span className="text-white font-bold text-sm">D</span>
            </div>
            <span className="text-lg font-bold text-white">DCC Lend</span>
          </Link>

          {/* Navigation */}
          <nav className="hidden sm:flex items-center space-x-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={clsx(
                  'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  location.pathname === item.to
                    ? 'bg-dcc-600/20 text-dcc-400'
                    : 'text-slate-400 hover:text-white hover:bg-surface-light',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Wallet Connect (placeholder) */}
          <button className="btn-primary text-sm">Connect Wallet</button>
        </div>
      </div>
    </header>
  );
}
