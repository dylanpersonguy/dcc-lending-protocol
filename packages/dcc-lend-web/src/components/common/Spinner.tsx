/**
 * DCC Lend Web — Loading Spinner Component
 */

import React from 'react';

export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const px = { sm: 20, md: 36, lg: 52 }[size];

  return (
    <div className="flex items-center justify-center">
      <div className="relative" style={{ width: px, height: px }}>
        {/* Outer ring */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            border: '2px solid rgba(255,255,255,0.04)',
          }}
        />
        {/* Spinning gradient ring */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            border: '2px solid transparent',
            borderTopColor: '#7c5cfc',
            borderRightColor: 'rgba(109, 159, 255, 0.5)',
            animation: 'spinnerRotate 800ms cubic-bezier(0.4, 0, 0.2, 1) infinite',
          }}
        />
        {/* Inner glow */}
        <div
          className="absolute rounded-full"
          style={{
            inset: '30%',
            background: 'rgba(124, 92, 252, 0.15)',
            filter: 'blur(4px)',
            animation: 'spinnerPulse 1.5s ease-in-out infinite',
          }}
        />
      </div>
      <style>{`
        @keyframes spinnerRotate { to { transform: rotate(360deg); } }
        @keyframes spinnerPulse { 0%, 100% { opacity: 0.3; } 50% { opacity: 0.8; } }
      `}</style>
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 animate-fade-in">
      <Spinner size="lg" />
      <p className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Loading...</p>
    </div>
  );
}
