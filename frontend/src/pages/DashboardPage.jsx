import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI } from '../services/api';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Badge from '../components/common/Badge';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardAPI.getOverview();
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load system overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading) return <LoadingSpinner message="Loading PredictiveBug dashboard..." />;
  if (error) return <ErrorMessage message={error} onRetry={fetchOverview} />;

  const riskDist = data?.risk_distribution || { high: 0, medium: 0, low: 0 };
  const pieData = [
    { name: 'High Risk', value: riskDist.high, color: '#ef4444' },
    { name: 'Medium Risk', value: riskDist.medium, color: '#f59e0b' },
    { name: 'Low Risk', value: riskDist.low, color: '#22c55e' },
  ].filter(d => d.value > 0);

  const barData = [
    { name: 'High Risk', count: riskDist.high, fill: '#ef4444' },
    { name: 'Medium Risk', count: riskDist.medium, fill: '#f59e0b' },
    { name: 'Low Risk', count: riskDist.low, fill: '#22c55e' },
  ];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">📊 Analytics & Prediction Dashboard</h1>
          <p className="page-subtitle">Cross-project defect analytics, risk distribution, and repository intelligence</p>
        </div>
        <Link to="/projects/create" className="btn btn-primary">
          + New Project
        </Link>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        <StatCard icon="📁" label="Total Projects" value={data?.total_projects} color="blue" />
        <StatCard icon="🔗" label="Connected Repos" value={data?.connected_repos} color="purple" />
        <StatCard icon="📝" label="Commits Analyzed" value={data?.total_commits} color="cyan" />
        <StatCard icon="🧩" label="Modules Identified" value={data?.total_modules} color="yellow" />
      </div>

      <div className="grid-4" style={{ marginBottom: 28 }}>
        <StatCard icon="🐛" label="Historical Defects" value={data?.total_bugs} color="red" />
        <StatCard icon="🎯" label="Predictions Generated" value={data?.total_predictions} color="green" />
        <StatCard icon="⚠️" label="High-Risk Modules" value={riskDist.high} color="red" />
        <StatCard icon="🛡️" label="Low-Risk Modules" value={riskDist.low} color="green" />
      </div>

      {/* Visual Charts */}
      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Defect Risk Distribution (Proportion)</div>
              <div className="card-subtitle">Module classification by defect likelihood</div>
            </div>
          </div>
          {pieData.length > 0 ? (
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No prediction data available yet. Connect a repository and run ML training.
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Risk Severity Breakdown</div>
              <div className="card-subtitle">Volume of modules per risk bracket</div>
            </div>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3150" />
                <XAxis dataKey="name" stroke="#9aa0c7" />
                <YAxis stroke="#9aa0c7" allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#1e2235', borderColor: '#2d3150' }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {barData.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Projects List */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Your Projects</div>
            <div className="card-subtitle">Quick access to repository predictions and analysis</div>
          </div>
          <Link to="/projects" className="btn btn-sm btn-secondary">
            View All Projects →
          </Link>
        </div>

        {data?.recent_projects?.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Status</th>
                  <th>Created Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_projects.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      <Link to={`/projects/${p.id}`} style={{ color: 'var(--accent-blue)' }}>
                        {p.name}
                      </Link>
                    </td>
                    <td>
                      <Badge variant={p.status === 'analyzed' ? 'success' : p.status === 'error' ? 'error' : 'info'}>
                        {p.status}
                      </Badge>
                    </td>
                    <td>{new Date(p.created_at).toLocaleDateString()}</td>
                    <td>
                      <Link to={`/projects/${p.id}`} className="btn btn-sm btn-secondary">
                        Open Project
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
            <p>You haven't created any projects yet.</p>
            <Link to="/projects/create" className="btn btn-primary" style={{ marginTop: 12 }}>
              Create Your First Project
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
