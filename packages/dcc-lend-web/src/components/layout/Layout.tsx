/**
 * DCC Lend Web — Layout Component
 */

import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header.js';

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Ambient gradient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div
          className="absolute animate-ambient"
          style={{
            top: '-10%', left: '-5%',
            width: '600px', height: '600px',
            borderRadius: '50%',
            background: 'rgba(124, 92, 252, 0.08)',
            filter: 'blur(120px)',
          }}
        />
        <div
          className="absolute animate-ambient-slow"
          style={{
            top: '30%', right: '-10%',
            width: '500px', height: '500px',
            borderRadius: '50%',
            background: 'rgba(92, 239, 214, 0.05)',
            filter: 'blur(120px)',
          }}
        />
        <div
          className="absolute animate-ambient-fast"
          style={{
            bottom: '-5%', left: '30%',
            width: '550px', height: '550px',
            borderRadius: '50%',
            background: 'rgba(109, 159, 255, 0.06)',
            filter: 'blur(120px)',
          }}
        />
      </div>

      <Header />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        <Outlet />
      </main>

      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }} className="py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <span style={{ color: 'rgba(255,255,255,0.3)' }} className="text-sm">DCC Lend &mdash; Decentralized Lending on DecentralChain</span>
            <div className="flex items-center gap-3">
              <span className="pulse-dot" />
              <span style={{ color: 'rgba(255,255,255,0.3)' }} className="text-xs font-medium">Operational</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
