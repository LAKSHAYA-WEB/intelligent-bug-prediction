import React from 'react';

export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="alert alert-error">
      <span>⚠️</span>
      <div>
        <div>{message}</div>
        {onRetry && (
          <button onClick={onRetry} className="btn btn-sm btn-secondary" style={{ marginTop: 8 }}>
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
