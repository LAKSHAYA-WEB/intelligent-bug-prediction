import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { projectsAPI, dashboardAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Badge from '../../components/common/Badge';
import StatCard from '../../components/common/StatCard';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, dRes] = await Promise.all([
        projectsAPI.getById(id),
        dashboardAPI.getDashboard(id),
      ]);
      setProject(pRes.data);
      setDashboard(dRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load project details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  if (loading) return <LoadingSpinner message="Loading project details..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadData} />;

  const repo = project?.repository;
  const pieData = dashboard?.risk_distribution
    ? [
        { name: 'High Risk', value: dashboard.risk_distribution.high, color: '#ef4444' },
        { name: 'Medium Risk', value: dashboard.risk_distribution.medium, color: '#f59e0b' },
        { name: 'Low Risk', value: dashboard.risk_distribution.low, color: '#22c55e' },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
            <h1 className="page-title" style={{ margin: 0 }}>{project?.name}</h1>
            <Badge variant={project?.status === 'analyzed' ? 'success' : project?.status === 'error' ? 'error' : 'info'}>
              {project?.status}
            </Badge>
          </div>
          <p className="page-subtitle">{project?.description || 'No description provided.'}</p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <Link to={`/projects/${id}/github`} className="btn btn-secondary">
            🔗 Repository Settings
          </Link>
          <Link to={`/projects/${id}/reports`} className="btn btn-primary">
            📄 View Reports
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <StatCard icon="📝" label="Commits Collected" value={project?.commit_count} color="blue" />
        <StatCard icon="🧩" label="Modules Analyzed" value={project?.module_count} color="purple" />
        <StatCard icon="🎯" label="Risk Predictions" value={project?.prediction_count} color="green" />
        <StatCard icon="🐛" label="Historical Defects" value={dashboard?.stats?.total_bugs} color="red" />
      </div>

      {/* Repository Card & Risk Breakdown */}
      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Connected Repository</div>
              <div className="card-subtitle">GitHub integration status</div>
            </div>
            {repo && (
              <Link to={`/projects/${id}/github`} className="btn btn-sm btn-secondary">
                Sync / Refresh
              </Link>
            )}
          </div>

          {repo ? (
            <div>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--accent-blue)', marginBottom: 8 }}>
                <a href={repo.github_url} target="_blank" rel="noopener noreferrer">
                  {repo.full_name} ↗
                </a>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                {repo.description || 'No repository description available.'}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, fontSize: 13 }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Language:</span> <b>{repo.primary_language || 'Various'}</b></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Branch:</span> <b>{repo.default_branch}</b></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Stars:</span> ⭐ {repo.stars}</div>
                <div><span style={{ color: 'var(--text-muted)' }}>Type:</span> {repo.is_private ? '🔒 Private' : '🌐 Public'}</div>
                <div style={{ gridColumn: 'span 2' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Last Synced:</span>{' '}
                  {repo.last_synced_at ? new Date(repo.last_synced_at).toLocaleString() : 'Never'}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🔗</div>
              <p>No GitHub repository linked to this project yet.</p>
              <Link to={`/projects/${id}/github`} className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
                Connect Repository Now
              </Link>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Module Risk Proportion</div>
              <div className="card-subtitle">Predicted defect probabilities</div>
            </div>
            <Link to={`/projects/${id}/predictions`} className="btn btn-sm btn-secondary">
              View All
            </Link>
          </div>

          {pieData.length > 0 ? (
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`p-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-muted)' }}>
              <p>Predictions have not been run for this project yet.</p>
              <Link to={`/projects/${id}/training`} className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
                Train ML Model
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Analysis & Prediction Workflow Navigation */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Analysis & Prediction Workflow</div>
          <div className="card-subtitle">Execute each stage of the bug prediction and risk analysis pipeline</div>
        </div>

        <div className="grid-3" style={{ gap: 14 }}>
          <div
            className="card"
            style={{ background: 'var(--bg-secondary)', cursor: 'pointer' }}
            onClick={() => navigate(`/projects/${id}/github`)}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>🔗 1. Repository Sync</div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Connect repository, collect commits and analyze file churn history.</p>
          </div>

          <div
            className="card"
            style={{ background: 'var(--bg-secondary)', cursor: 'pointer' }}
            onClick={() => navigate(`/projects/${id}/metrics`)}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>📏 2. Code Metrics</div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Examine LOC, Cyclomatic Complexity via Radon, and churn frequency.</p>
          </div>

          <div
            className="card"
            style={{ background: 'var(--bg-secondary)', cursor: 'pointer' }}
            onClick={() => navigate(`/projects/${id}/bugs`)}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>🐛 3. Historical Defects</div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Collect GitHub issues labeled as bugs or import CSV historical defect logs.</p>
          </div>

          <div
            className="card"
            style={{ background: 'var(--bg-secondary)', cursor: 'pointer' }}
            onClick={() => navigate(`/projects/${id}/training`)}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>🤖 4. ML Model Training</div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Train and compare Random Forest, Gradient Boosting, Decision Tree, etc.</p>
          </div>

          <div
            className="card"
            style={{ background: 'var(--bg-secondary)', cursor: 'pointer' }}
            onClick={() => navigate(`/projects/${id}/predictions`)}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>🎯 5. Bug Predictions</div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Evaluate defect probabilities and inspect Low/Medium/High risk classifications.</p>
          </div>

          <div
            className="card"
            style={{ background: 'var(--bg-secondary)', cursor: 'pointer' }}
            onClick={() => navigate(`/projects/${id}/impact`)}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>🌐 6. Impact Propagation</div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Analyze dependency cascades and ripple effects of changed files.</p>
          </div>

          <div
            className="card"
            style={{ background: 'var(--bg-secondary)', cursor: 'pointer' }}
            onClick={() => navigate(`/projects/${id}/testing`)}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>✅ 7. Testing Strategy</div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>View AI test order recommendations and log execution outcomes.</p>
          </div>

          <div
            className="card"
            style={{ background: 'var(--bg-secondary)', cursor: 'pointer' }}
            onClick={() => navigate(`/projects/${id}/reports`)}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>📄 8. Export Reports</div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Download comprehensive project analysis reports in PDF and CSV format.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
