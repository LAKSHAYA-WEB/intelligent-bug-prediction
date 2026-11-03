import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const navGroups = [
  {
    label: 'Main',
    items: [
      { path: '/dashboard', icon: '📊', label: 'Dashboard' },
      { path: '/projects', icon: '📁', label: 'Projects' },
    ]
  },
];

const projectNavGroups = (id) => [
  {
    label: 'Repository',
    items: [
      { path: `/projects/${id}/github`, icon: '🔗', label: 'GitHub Integration' },
      { path: `/projects/${id}/commits`, icon: '📝', label: 'Commit History' },
    ]
  },
  {
    label: 'Analysis',
    items: [
      { path: `/projects/${id}/metrics`, icon: '📏', label: 'Code Metrics' },
      { path: `/projects/${id}/bugs`, icon: '🐛', label: 'Bug History' },
      { path: `/projects/${id}/features`, icon: '🔬', label: 'Feature Analysis' },
    ]
  },
  {
    label: 'Machine Learning',
    items: [
      { path: `/projects/${id}/training`, icon: '🤖', label: 'ML Training' },
      { path: `/projects/${id}/predictions`, icon: '🎯', label: 'Bug Prediction' },
      { path: `/projects/${id}/risk`, icon: '⚠️', label: 'Risk Analysis' },
    ]
  },
  {
    label: 'Impact & Testing',
    items: [
      { path: `/projects/${id}/impact`, icon: '🌐', label: 'Impact Propagation' },
      { path: `/projects/${id}/testing`, icon: '✅', label: 'Testing Plan' },
      { path: `/projects/${id}/reports`, icon: '📄', label: 'Reports' },
    ]
  },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  
  // Extract project ID from URL
  const projectMatch = location.pathname.match(/\/projects\/(\d+)/);
  const projectId = projectMatch ? projectMatch[1] : null;

  const groups = projectId 
    ? [...navGroups, ...projectNavGroups(projectId)]
    : navGroups;

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🔮</div>
        <div>
          <div className="sidebar-logo-text">PredictiveBug</div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Bug Prediction System</div>
        </div>
      </div>
      
      <nav className="sidebar-nav">
        {groups.map((group) => (
          <div key={group.label} className="sidebar-section">
            <div className="sidebar-section-label">{group.label}</div>
            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <span className="link-icon">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      
      <div className="sidebar-footer">
        <NavLink to="/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <span className="link-icon">👤</span>
          {user?.username || 'Profile'}
        </NavLink>
        <div className="sidebar-link" onClick={logout} style={{ cursor: 'pointer', color: 'var(--accent-red)' }}>
          <span className="link-icon">🚪</span>
          Logout
        </div>
      </div>
    </aside>
  );
}
