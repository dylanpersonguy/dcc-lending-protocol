/**
 * DCC Lend Web — Stat Card with icon box & gradient accent bar
 */

import React from 'react';

interface StatCardProps {
  label: string;
  value: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon?: string;
}

export function StatCard({ label, value, change, changeType = 'neutral', icon }: StatCardProps) {
  return (
    <div className="card card-accent" style={{ overflow: 'hidden' }}>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="stat-label">{label}</p>
          <p className="stat-value">{value}</p>
          {change && (
            <p
              className="text-xs font-medium"
              style={{
                color:
                  changeType === 'positive'
                    ? '#34d399'
                    : changeType === 'negative'
                      ? '#f87171'
                      : 'rgba(255,255,255,0.4)',
              }}
            >
              {change}
            </p>
          )}
        </div>
        {icon && (
          <div
            className="icon-box"
            style={{ background: 'rgba(124, 92, 252, 0.15)' }}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
