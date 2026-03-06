/**
 * DCC Lend Web — App Router
 */

import React from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from './components/layout/Layout.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { MarketsPage } from './pages/MarketsPage.js';
import { MarketDetailPage } from './pages/MarketDetailPage.js';
import { PortfolioPage } from './pages/PortfolioPage.js';
import { EventsPage } from './pages/EventsPage.js';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/markets', element: <MarketsPage /> },
      { path: '/markets/:marketId', element: <MarketDetailPage /> },
      { path: '/portfolio', element: <PortfolioPage /> },
      { path: '/events', element: <EventsPage /> },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
