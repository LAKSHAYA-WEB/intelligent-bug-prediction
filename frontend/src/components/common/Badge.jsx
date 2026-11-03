import React from 'react';

const variantClasses = {
  HIGH: 'badge-high',
  MEDIUM: 'badge-medium',
  LOW: 'badge-low',
  high: 'badge-high',
  medium: 'badge-medium',
  low: 'badge-low',
  success: 'badge-success',
  error: 'badge-error',
  warning: 'badge-warning',
  info: 'badge-info',
  completed: 'badge-success',
  pending: 'badge-warning',
  in_progress: 'badge-info',
};

export default function Badge({ variant = 'info', children, style = {} }) {
  const cls = variantClasses[variant] || 'badge-info';
  return (
    <span className={`badge ${cls}`} style={style}>
      {children}
    </span>
  );
}
