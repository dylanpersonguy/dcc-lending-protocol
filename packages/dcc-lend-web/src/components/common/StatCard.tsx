/**
 * DCC Lend Web — Reusable Stat Card
 */

import React from 'react';
import { clsx } from 'clsx';

interface StatCardProps {
  label: string;
  value: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
}

export function StatCard({ label, value, change, changeType = 'neutral', icon }: StatCardProps) {
  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <p className="stat-label">{label}</p>
        {icon && <div className="text-slate-500">{icon}</div>}
      </div>
      <p className="stat-value mt-2">{value}</p>
      {change && (
        <p
          className={clsx(
            'text-sm mt-1',
            changeType === 'positive' && 'text-accent-green',
            changeType === 'negative' && 'text-accent-red',
            changeType === 'neutral' && 'text-slate-400',
          )}
        >
          {change}
        </p>
      )}
    </div>
  );
}
