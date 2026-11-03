import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from 'react-router-dom';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/projects': 'Projects',
  '/profile': 'User Profile',
};

function getTitle(pathname) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.includes('/github')) return 'GitHub Integration';
  if (pathname.includes('/commits')) return 'Commit History';
  if (pathname.includes('/metrics')) return 'Code Metrics';
  if (pathname.includes('/bugs')) return 'Bug Analysis';
  if (pathname.includes('/features')) return 'Feature Analysis';
  if (pathname.includes('/training')) return 'ML Training';
  if (pathname.includes('/predictions')) return 'Bug Prediction';
  if (pathname.includes('/risk')) return 'Risk Analysis';
  if (pathname.includes('/impact')) return 'Impact Propagation';
  if (pathname.includes('/testing')) return 'Testing Plan';
  if (pathname.includes('/reports')) return 'Reports';
  if (pathname.includes('/projects/create')) return 'Create Project';
  if (pathname.includes('/projects/')) return 'Project Details';
  return 'PredictiveBug';
}

export default function TopBar({ onMenuClick }) {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <header className="top-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <h1 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
          {getTitle(location.pathname)}
        </h1>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 32, height: 32,
          background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))',
          borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, fontWeight: 700, color: 'white'
        }}>
          {user?.username?.[0]?.toUpperCase() || 'U'}
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 500 }}>{user?.full_name || user?.username}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user?.email}</div>
        </div>
      </div>
    </header>
  );
}
