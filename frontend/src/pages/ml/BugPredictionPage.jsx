import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { mlAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';

export default function BugPredictionPage() {
  const { id } = useParams();
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Configurable thresholds
  const [lowThreshold, setLowThreshold] = useState(39);
  const [highThreshold, setHighThreshold] = useState(70);

  const fetchPredictions = async () => {
    setLoading(true);
    try {
      const res = await mlAPI.getPredictions(id);
      setPredictions(res.data);
    } catch (err) {
      setError('Failed to fetch defect predictions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPredictions();
  }, [id]);

  const handleRunPredictions = async () => {
    setRunning(true);
    try {
      const res = await fetch(`/api/predictions/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('predictivebug_token')}`,
        },
        body: JSON.stringify({
          low_threshold: Number(lowThreshold),
          high_threshold: Number(highThreshold),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Prediction failed');
      toast.success(data.message || 'Bug predictions computed successfully!');
      fetchPredictions();
    } catch (err) {
      toast.error(err.message || 'Failed to generate predictions.');
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading bug predictions..." />;
  if (error) return <ErrorMessage message={error} onRetry={fetchPredictions} />;

  const filtered = predictions.filter((p) => {
    const matchesCategory = categoryFilter === 'ALL' || p.risk_category === categoryFilter;
    const matchesSearch =
      p.module_path.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.module_name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">🎯 Defect Probability & Bug Prediction</h1>
          <p className="page-subtitle">Module-level defect likelihood predicted by the active machine learning model</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={handleRunPredictions} disabled={running}>
            {running ? 'Running ML Inference...' : '⚡ Generate Predictions'}
          </button>
          <Link to={`/projects/${id}/testing`} className="btn btn-secondary">
            Testing Plan →
          </Link>
        </div>
      </div>

      {/* Threshold Configurations & Filters */}
      <div className="card" style={{ marginBottom: 24, padding: 16 }}>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <label className="form-label" style={{ marginBottom: 4 }}>Filter Risk</label>
            <select
              className="form-select"
              style={{ width: 140 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              <option value="HIGH">High Risk</option>
              <option value="MEDIUM">Medium Risk</option>
              <option value="LOW">Low Risk</option>
            </select>
          </div>

          <div style={{ flex: 1, minWidth: 240 }}>
            <label className="form-label" style={{ marginBottom: 4 }}>Search Module</label>
            <input
              type="text"
              className="form-input"
              placeholder="🔍 Search by path or file name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" style={{ marginBottom: 4 }}>Medium Threshold (Score &lt;)</label>
            <input
              type="number"
              className="form-input"
              style={{ width: 110 }}
              value={lowThreshold}
              onChange={(e) => setLowThreshold(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" style={{ marginBottom: 4 }}>High Threshold (Score &gt;=)</label>
            <input
              type="number"
              className="form-input"
              style={{ width: 110 }}
              value={highThreshold}
              onChange={(e) => setHighThreshold(e.target.value)}
            />
          </div>
        </div>
      </div>

      {predictions.length === 0 ? (
        <EmptyState
          icon="🎯"
          title="No Predictions Generated"
          message="Run the machine learning inference engine to calculate defect probability across all project modules."
          action={
            <button className="btn btn-primary" onClick={handleRunPredictions}>
              Generate Predictions Now
            </button>
          }
        />
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Module Path</th>
                  <th>Risk Category</th>
                  <th>Risk Score (0–100)</th>
                  <th>Defect Probability</th>
                  <th>Explanation & Risk Factors</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>
                      {p.module_path}
                    </td>
                    <td>
                      <Badge variant={p.risk_category}>{p.risk_category}</Badge>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{
                          fontWeight: 700,
                          color: p.risk_category === 'HIGH' ? 'var(--accent-red)' : p.risk_category === 'MEDIUM' ? 'var(--accent-yellow)' : 'var(--accent-green)'
                        }}>
                          {p.risk_score.toFixed(1)}
                        </span>
                        <div className="progress-bar" style={{ width: 60, height: 4 }}>
                          <div
                            className="progress-fill"
                            style={{
                              width: `${Math.min(100, p.risk_score)}%`,
                              background: p.risk_category === 'HIGH' ? 'var(--accent-red)' : p.risk_category === 'MEDIUM' ? 'var(--accent-yellow)' : 'var(--accent-green)'
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>{(p.defect_probability * 100).toFixed(1)}%</td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 450 }}>
                      {p.explanation || 'Analyzed via ML feature weights.'}
                    </td>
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
