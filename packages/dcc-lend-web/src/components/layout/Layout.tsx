/**
 * DCC Lend Web — Layout Component
 */

import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Header } from './Header.js';

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Ambient gradient orbs — drift animation */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div
          className="absolute animate-ambient"
          style={{
            top: '-12%', left: '-8%',
            width: '700px', height: '700px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(124, 92, 252, 0.1) 0%, transparent 70%)',
            filter: 'blur(80px)',
          }}
        />
        <div
          className="absolute animate-ambient-slow"
          style={{
            top: '25%', right: '-12%',
            width: '600px', height: '600px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(92, 239, 214, 0.06) 0%, transparent 70%)',
            filter: 'blur(80px)',
          }}
        />
        <div
          className="absolute animate-ambient-fast"
          style={{
            bottom: '-8%', left: '25%',
            width: '650px', height: '650px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(109, 159, 255, 0.07) 0%, transparent 70%)',
            filter: 'blur(80px)',
          }}
        />
        {/* Subtle grid pattern */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)
            `,
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(ellipse at 50% 0%, black 0%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 50% 0%, black 0%, transparent 70%)',
          }}
        />
      </div>

      <Header />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="page-enter">
          <Outlet />
        </div>
      </main>

      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }} className="py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span style={{ color: 'rgba(255,255,255,0.25)' }} className="text-sm">DCC Lend</span>
              <span style={{ color: 'rgba(255,255,255,0.08)' }}>|</span>
              <div className="flex items-center gap-3">
                <Link to="/" className="text-xs transition-colors" style={{ color: 'rgba(255,255,255,0.25)' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'rgba(255,255,255,0.6)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.25)'}
                >Dashboard</Link>
                <Link to="/markets" className="text-xs transition-colors" style={{ color: 'rgba(255,255,255,0.25)' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'rgba(255,255,255,0.6)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.25)'}
                >Markets</Link>
                <Link to="/events" className="text-xs transition-colors" style={{ color: 'rgba(255,255,255,0.25)' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'rgba(255,255,255,0.6)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.25)'}
                >Events</Link>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="pulse-dot" />
              <span style={{ color: 'rgba(255,255,255,0.25)' }} className="text-xs font-medium">All Systems Operational</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
