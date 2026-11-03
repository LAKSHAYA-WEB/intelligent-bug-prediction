import React from 'react';

const colorStyles = {
  blue: { bg: 'var(--accent-blue-light)', color: 'var(--accent-blue)' },
  green: { bg: 'var(--accent-green-light)', color: 'var(--accent-green)' },
  red: { bg: 'var(--accent-red-light)', color: 'var(--accent-red)' },
  yellow: { bg: 'var(--accent-yellow-light)', color: 'var(--accent-yellow)' },
  purple: { bg: 'rgba(168, 85, 247, 0.15)', color: 'var(--accent-purple)' },
  cyan: { bg: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' },
};

export default function StatCard({ icon, label, value, color = 'blue', trend = null }) {
  const c = colorStyles[color] || colorStyles.blue;
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: c.bg, color: c.color }}>
        {icon}
      </div>
      <div className="stat-content">
        <div className="stat-value">{value ?? '0'}</div>
        <div className="stat-label">{label}</div>
        {trend !== null && (
          <div style={{ fontSize: 11, color: trend >= 0 ? 'var(--accent-green)' : 'var(--accent-red)', marginTop: 2 }}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </div>
        )}
      </div>
    </div>
  );
}
