import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { metricsAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

export default function CodeMetricsPage() {
  const { id } = useParams();
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState('cyclomatic_complexity');
  const [sortOrder, setSortOrder] = useState('desc');

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await metricsAPI.getMetrics(id);
      setMetrics(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load code metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, [id]);

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      // Calculate metrics endpoint
      const res = await fetch(`/api/metrics/${id}/calculate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('predictivebug_token')}`,
        },
      });
      const data = await res.json();
      toast.success(data.message || 'Metrics recalculated successfully!');
      fetchMetrics();
    } catch (err) {
      toast.error('Failed to recalculate metrics.');
    } finally {
      setRecalculating(false);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  if (loading) return <LoadingSpinner message="Calculating and loading software code metrics..." />;
  if (error) return <ErrorMessage message={error} onRetry={fetchMetrics} />;

  const sorted = [...metrics].sort((a, b) => {
    const valA = a[sortField] ?? 0;
    const valB = b[sortField] ?? 0;
    if (typeof valA === 'string') {
      return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return sortOrder === 'asc' ? valA - valB : valB - valA;
  });

  const filtered = sorted.filter((m) =>
    m.module_path.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.module_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const topComplexity = [...metrics]
    .sort((a, b) => b.cyclomatic_complexity - a.cyclomatic_complexity)
    .slice(0, 8)
    .map((m) => ({
      name: m.module_name.length > 15 ? m.module_name.slice(0, 13) + '..' : m.module_name,
      complexity: m.cyclomatic_complexity,
    }));

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">📏 Software Code Metrics</h1>
          <p className="page-subtitle">Module-level lines of code, Cyclomatic Complexity, code churn, and defect density</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="btn btn-primary"
            onClick={handleRecalculate}
            disabled={recalculating}
          >
            {recalculating ? 'Analyzing Source Code...' : '⚡ Recalculate Metrics'}
          </button>
        </div>
      </div>

      {metrics.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <div>
              <div className="card-title">Highest Cyclomatic Complexity Modules</div>
              <div className="card-subtitle">Identified via Radon AST & Structural Complexity Analysis</div>
            </div>
          </div>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topComplexity} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3150" />
                <XAxis dataKey="name" stroke="#9aa0c7" angle={-15} textAnchor="end" />
                <YAxis stroke="#9aa0c7" />
                <Tooltip contentStyle={{ backgroundColor: '#1e2235', borderColor: '#2d3150' }} />
                <Bar dataKey="complexity" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          className="form-input"
          placeholder="🔍 Search modules by file path or name..."
          style={{ maxWidth: 420 }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {metrics.length === 0 ? (
        <EmptyState
          icon="📏"
          title="No Code Metrics Available"
          message="Synchronize repository commits to extract and compute module code metrics."
          action={
            <Link to={`/projects/${id}/github`} className="btn btn-primary">
              Sync Repository Now
            </Link>
          }
        />
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th onClick={() => handleSort('module_path')} style={{ cursor: 'pointer' }}>
                    Module Path {sortField === 'module_path' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th>Language</th>
                  <th onClick={() => handleSort('loc')} style={{ cursor: 'pointer' }}>
                    LOC {sortField === 'loc' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('cyclomatic_complexity')} style={{ cursor: 'pointer' }}>
                    Complexity {sortField === 'cyclomatic_complexity' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('commit_count')} style={{ cursor: 'pointer' }}>
                    Commits {sortField === 'commit_count' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('code_churn')} style={{ cursor: 'pointer' }}>
                    Churn {sortField === 'code_churn' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('contributor_count')} style={{ cursor: 'pointer' }}>
                    Authors {sortField === 'contributor_count' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('historical_defect_count')} style={{ cursor: 'pointer' }}>
                    Bugs {sortField === 'historical_defect_count' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('defect_density')} style={{ cursor: 'pointer' }}>
                    Defect Density {sortField === 'defect_density' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th onClick={() => handleSort('recent_change_frequency')} style={{ cursor: 'pointer' }}>
                    Recent Freq {sortField === 'recent_change_frequency' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr key={m.module_id}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: 12 }}>
                      {m.module_path}
                    </td>
                    <td>{m.language || 'Unknown'}</td>
                    <td>{m.loc}</td>
                    <td>
                      <span style={{
                        color: m.cyclomatic_complexity > 10 ? 'var(--accent-red)' : m.cyclomatic_complexity > 5 ? 'var(--accent-yellow)' : 'var(--accent-green)',
                        fontWeight: 600
                      }}>
                        {m.cyclomatic_complexity.toFixed(1)}
                      </span>
                    </td>
                    <td>{m.commit_count}</td>
                    <td>{m.code_churn}</td>
                    <td>{m.contributor_count}</td>
                    <td>
                      <span style={{ color: m.historical_defect_count > 0 ? 'var(--accent-red)' : 'inherit', fontWeight: m.historical_defect_count > 0 ? 600 : 400 }}>
                        {m.historical_defect_count}
                      </span>
                    </td>
                    <td>{m.defect_density.toFixed(2)} /kLOC</td>
                    <td>{m.recent_change_frequency.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
