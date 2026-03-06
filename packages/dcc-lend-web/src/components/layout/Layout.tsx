/**
 * DCC Lend Web — Layout Component
 */

import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header.js';

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-800 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-slate-500">
          DCC Lend &mdash; Decentralized Lending on DecentralChain
        </div>
      </footer>
    </div>
  );
}
