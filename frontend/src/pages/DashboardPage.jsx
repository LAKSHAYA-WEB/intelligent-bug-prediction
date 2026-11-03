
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

  const sectionStyle = {
    borderRadius: 14,
    border: '1px solid var(--border-color, #303650)',
    padding: 22,
    marginBottom: 24
  };

  const headingStyle = {
    fontSize: 17,
    fontWeight: 700,
    marginBottom: 6
  };

  return (
    <div style={{ paddingBottom: 25 }}>

      {/* Dashboard Header */}
      <div className="page-header" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 28
      }}>
        <div>
          <p style={{
            color: 'var(--accent-blue)',
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1.5,
            marginBottom: 8
          }}>
            PREDICTIVEBUG / OVERVIEW
          </p>
          <h1 className="page-title">Analytics Dashboard</h1>
          <p className="page-subtitle">
            Monitor project health, defect risks and repository intelligence.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="btn btn-secondary"
            onClick={fetchOverview}
            disabled={loading}
          >
            ↻ Refresh
          </button>
          <Link to="/projects/create" className="btn btn-primary">
            + New Project
          </Link>
        </div>
      </div>

      {/* Project Statistics */}
      <h3 style={headingStyle}>Project Overview</h3>
      <p className="page-subtitle" style={{ marginBottom: 16 }}>
        A quick summary of your system activity.
      </p>

      <div className="grid-4" style={{ gap: 16, marginBottom: 20 }}>
        <StatCard icon="📁" label="Total Projects" value={data?.total_projects} color="blue" />
        <StatCard icon="🔗" label="Connected Repos" value={data?.connected_repos} color="purple" />
        <StatCard icon="📝" label="Commits Analyzed" value={data?.total_commits} color="cyan" />
        <StatCard icon="🧩" label="Modules Identified" value={data?.total_modules} color="yellow" />
      </div>

      <h3 style={headingStyle}>Defect Intelligence</h3>
      <p className="page-subtitle" style={{ marginBottom: 16 }}>
        Understand historical defects and predicted risks.
      </p>

      <div className="grid-4" style={{ gap: 16, marginBottom: 28 }}>
        <StatCard icon="🐛" label="Historical Defects" value={data?.total_bugs} color="red" />
        <StatCard icon="🎯" label="Predictions Generated" value={data?.total_predictions} color="green" />
        <StatCard icon="⚠️" label="High-Risk Modules" value={riskDist.high} color="red" />
        <StatCard icon="🛡️" label="Low-Risk Modules" value={riskDist.low} color="green" />
      </div>

      {/* Analytics Charts */}
      <h3 style={headingStyle}>Risk Analytics</h3>
      <p className="page-subtitle" style={{ marginBottom: 16 }}>
        Visual representation of module defect risk.
      </p>

      <div className="grid-2" style={{ gap: 20, marginBottom: 28 }}>

        <div className="card" style={sectionStyle}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={headingStyle}>Risk Distribution</h3>
            <p className="page-subtitle">
              Percentage of modules in each risk category.
            </p>
          </div>

          {pieData.length > 0 ? (
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{
              textAlign: 'center',
              padding: 65,
              color: 'var(--text-muted)'
            }}>
              <div style={{ fontSize: 35, marginBottom: 10 }}>📊</div>
              No prediction data available yet.
            </div>
          )}
        </div>

        <div className="card" style={sectionStyle}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={headingStyle}>Risk Severity Breakdown</h3>
            <p className="page-subtitle">
              Number of modules in each risk category.
            </p>
          </div>

          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 15, right: 15, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#343952" />
                <XAxis dataKey="name" stroke="#9aa0c7" />
                <YAxis stroke="#9aa0c7" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e2235',
                    border: '1px solid #343952',
                    borderRadius: 8
                  }}
                />
                <Bar dataKey="count" name="Modules" radius={[6, 6, 0, 0]}>
                  {barData.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Recent Projects */}
      <div className="card" style={sectionStyle}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 22
        }}>
          <div>
            <h3 style={headingStyle}>Recent Projects</h3>
            <p className="page-subtitle">
              Access your latest projects and predictions.
            </p>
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
                    <td style={{ fontWeight: 600 }}>
                      <Link
                        to={`/projects/${p.id}`}
                        style={{ color: 'var(--accent-blue)' }}
                      >
                        {p.name}
                      </Link>
                    </td>
                    <td>
                      <Badge variant={
                        p.status === 'analyzed'
                          ? 'success'
                          : p.status === 'error'
                          ? 'error'
                          : 'info'
                      }>
                        {p.status}
                      </Badge>
                    </td>
                    <td>{new Date(p.created_at).toLocaleDateString()}</td>
                    <td>
                      <Link to={`/projects/${p.id}`} className="btn btn-sm btn-secondary">
                        Open Project →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '45px 20px',
            borderRadius: 10,
            background: 'var(--bg-secondary, rgba(100,100,100,0.06))'
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📂</div>
            <h3 style={{ marginBottom: 8 }}>No Projects Yet</h3>
            <p className="page-subtitle">
              Create your first project to start predicting software defects.
            </p>
            <Link
              to="/projects/create"
              className="btn btn-primary"
              style={{ marginTop: 18 }}
            >
              + Create First Project
            </Link>
          </div>
        )}
      </div>

      {/* Footer */}
      <p style={{
        textAlign: 'center',
        color: 'var(--text-muted)',
        fontSize: 12,
        marginTop: 25
      }}>
        PredictiveBug • Intelligent Software Defect Prediction
      </p>

    </div>
  );
}
