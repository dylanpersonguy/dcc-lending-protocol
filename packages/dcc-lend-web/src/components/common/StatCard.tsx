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
    <div className="card card-accent group" style={{ overflow: 'hidden' }}>
      <div className="flex items-start justify-between">
        <div className="space-y-2.5">
          <p className="stat-label">{label}</p>
          <p className="stat-value">{value}</p>
          {change && (
            <div className="flex items-center gap-1.5">
              <span
                className="text-xs"
                style={{
                  color:
                    changeType === 'positive' ? '#34d399'
                    : changeType === 'negative' ? '#f87171'
                    : 'rgba(255,255,255,0.35)',
                }}
              >
                {changeType === 'positive' ? '↑' : changeType === 'negative' ? '↓' : ''}
              </span>
              <span
                className="text-xs font-medium"
                style={{
                  color:
                    changeType === 'positive' ? '#34d399'
                    : changeType === 'negative' ? '#f87171'
                    : 'rgba(255,255,255,0.35)',
                }}
              >
                {change}
              </span>
            </div>
          )}
        </div>
        {icon && (
          <div
            className="icon-box group-hover:scale-110"
            style={{
              background: 'rgba(124, 92, 252, 0.1)',
              border: '1px solid rgba(124, 92, 252, 0.1)',
            }}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
