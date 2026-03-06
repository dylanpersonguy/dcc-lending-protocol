/**
 * DCC Lend Web — Loading Spinner Component
 */

import React from 'react';

export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const px = { sm: 16, md: 32, lg: 48 }[size];

  return (
    <div className="flex items-center justify-center">
      <div
        style={{
          width: px,
          height: px,
          border: '2px solid rgba(255,255,255,0.06)',
          borderTopColor: '#7c5cfc',
          borderRadius: '50%',
          animation: 'spin 700ms linear infinite',
        }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <Spinner size="lg" />
    </div>
  );
}
