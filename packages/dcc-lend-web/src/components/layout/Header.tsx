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
    <header
      className="sticky top-0 z-50"
      style={{
        backdropFilter: 'blur(24px)',
        background: 'rgba(10, 10, 15, 0.5)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div
                className="absolute inset-0 rounded-xl blur-lg opacity-50 group-hover:opacity-70 transition-opacity"
                style={{ background: 'linear-gradient(135deg, #7c5cfc, #5cefd6)' }}
              />
              <div
                className="relative w-9 h-9 rounded-xl flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, #7c5cfc, #6d9fff)',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <span className="text-white font-bold text-sm">D</span>
              </div>
            </div>
            <span className="text-base font-bold text-white tracking-tight">DCC Lend</span>
          </Link>

          {/* Navigation */}
          <nav className="hidden sm:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={clsx(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                  location.pathname === item.to
                    ? 'text-white'
                    : 'text-white/50 hover:text-white',
                )}
                style={
                  location.pathname === item.to
                    ? { background: 'rgba(255,255,255,0.05)', border: 'none' }
                    : undefined
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
              <span className="pulse-dot" />
              <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>Live</span>
            </div>
            <button className="btn-primary text-sm" style={{ padding: '0.5rem 1rem' }}>
              Connect Wallet
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
