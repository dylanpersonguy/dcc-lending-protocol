/**
 * DCC Lend Web — Header Component
 */

import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { clsx } from 'clsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: '◈' },
  { to: '/markets', label: 'Markets', icon: '◇' },
  { to: '/portfolio', label: 'Portfolio', icon: '◆' },
  { to: '/events', label: 'Events', icon: '◉' },
];

export function Header() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-50"
      style={{
        backdropFilter: 'blur(30px) saturate(1.3)',
        background: 'rgba(10, 10, 15, 0.6)',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div
                className="absolute inset-0 rounded-xl blur-lg transition-opacity duration-500"
                style={{
                  background: 'linear-gradient(135deg, #7c5cfc, #5cefd6)',
                  opacity: 0.4,
                }}
              />
              <div
                className="relative w-9 h-9 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, #7c5cfc, #6d9fff)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  boxShadow: '0 4px 12px rgba(124, 92, 252, 0.2)',
                }}
              >
                <span className="text-white font-bold text-sm">D</span>
              </div>
            </div>
            <span className="text-base font-bold text-white tracking-tight">
              DCC <span style={{ color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>Lend</span>
            </span>
          </Link>

          {/* Navigation — desktop */}
          <nav className="hidden sm:flex items-center gap-0.5 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.02)' }}>
            {NAV_ITEMS.map((item) => {
              const isActive = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={clsx(
                    'relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300',
                    isActive
                      ? 'text-white'
                      : 'text-white/40 hover:text-white/80',
                  )}
                  style={isActive ? {
                    background: 'rgba(124, 92, 252, 0.12)',
                    boxShadow: '0 0 12px rgba(124, 92, 252, 0.08)',
                  } : undefined}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                      style={{ background: 'linear-gradient(90deg, #7c5cfc, #5cefd6)' }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.04)' }}>
              <span className="pulse-dot" />
              <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.45)' }}>Live</span>
            </div>
            <button className="btn-primary text-sm" style={{ padding: '0.5rem 1rem' }}>
              Connect Wallet
            </button>
            {/* Mobile hamburger */}
            <button
              className="sm:hidden flex flex-col gap-1.5 p-2"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              <span className={clsx('w-5 h-0.5 rounded-full bg-white/60 transition-all duration-300', mobileOpen && 'rotate-45 translate-y-2')} />
              <span className={clsx('w-5 h-0.5 rounded-full bg-white/60 transition-all duration-300', mobileOpen && 'opacity-0')} />
              <span className={clsx('w-5 h-0.5 rounded-full bg-white/60 transition-all duration-300', mobileOpen && '-rotate-45 -translate-y-2')} />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile nav */}
      <div
        className={clsx(
          'sm:hidden overflow-hidden transition-all duration-400',
          mobileOpen ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0',
        )}
        style={{ borderTop: mobileOpen ? '1px solid rgba(255,255,255,0.04)' : 'none' }}
      >
        <nav className="px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={clsx(
                  'block px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
                  isActive ? 'text-white' : 'text-white/50',
                )}
                style={isActive ? { background: 'rgba(124, 92, 252, 0.1)' } : undefined}
              >
                <span className="mr-2">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
