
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
  const [lowThreshold, setLowThreshold] = useState(39);
  const [highThreshold, setHighThreshold] = useState(70);

  const fetchPredictions = async () => {
    setLoading(true);
    setError('');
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
    if (Number(lowThreshold) >= Number(highThreshold) ||
        Number(lowThreshold) < 0 ||
        Number(highThreshold) > 100) {
      toast.error('Enter valid thresholds between 0 and 100.');
      return;
    }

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
      await fetchPredictions();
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
      (p.module_path || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.module_name || '').toLowerCase().includes(searchTerm.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const highCount = predictions.filter(p => p.risk_category === 'HIGH').length;
  const mediumCount = predictions.filter(p => p.risk_category === 'MEDIUM').length;
  const lowCount = predictions.filter(p => p.risk_category === 'LOW').length;

  const cardStyle = {
    padding: 20,
    borderRadius: 12,
    border: '1px solid var(--border-color)'
  };

  return (
    <div style={{ paddingBottom: 30 }}>

      {/* Header */}
      <div className="page-header" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 15,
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
            PREDICTIVEBUG / MACHINE LEARNING
          </p>

          <h1 className="page-title">Bug Prediction Analysis</h1>

          <p className="page-subtitle">
            Identify defect-prone modules using machine learning predictions.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary"
            onClick={handleRunPredictions}
            disabled={running}
          >
            {running ? 'Running ML...' : '⚡ Generate Predictions'}
          </button>

          <Link to={`/projects/${id}/testing`} className="btn btn-secondary">
            Testing Plan →
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <h3 style={{ fontSize: 18, marginBottom: 15 }}>Risk Overview</h3>

      <div className="grid-4" style={{ gap: 16, marginBottom: 25 }}>

        <div className="card" style={cardStyle}>
          <div style={{ fontSize: 25, marginBottom: 10 }}>🎯</div>
          <p className="page-subtitle">Total Predictions</p>
          <h2 style={{ fontSize: 28, marginTop: 6 }}>{predictions.length}</h2>
        </div>

        <div className="card" style={cardStyle}>
          <div style={{ fontSize: 25, marginBottom: 10 }}>🔴</div>
          <p className="page-subtitle">High Risk</p>
          <h2 style={{ fontSize: 28, color: 'var(--accent-red)', marginTop: 6 }}>
            {highCount}
          </h2>
        </div>

        <div className="card" style={cardStyle}>
          <div style={{ fontSize: 25, marginBottom: 10 }}>🟡</div>
          <p className="page-subtitle">Medium Risk</p>
          <h2 style={{ fontSize: 28, color: 'var(--accent-yellow)', marginTop: 6 }}>
            {mediumCount}
          </h2>
        </div>

        <div className="card" style={cardStyle}>
          <div style={{ fontSize: 25, marginBottom: 10 }}>🟢</div>
          <p className="page-subtitle">Low Risk</p>
          <h2 style={{ fontSize: 28, color: 'var(--accent-green)', marginTop: 6 }}>
            {lowCount}
          </h2>
        </div>

      </div>

      {/* Threshold Configuration */}
      <div className="card" style={{
        padding: 22,
        marginBottom: 25,
        borderRadius: 12
      }}>
        <h3 style={{ fontSize: 17, marginBottom: 6 }}>
          ⚙️ Prediction Configuration
        </h3>

        <p className="page-subtitle" style={{ marginBottom: 20 }}>
          Configure risk thresholds before running the ML prediction engine.
        </p>

        <div style={{
          display: 'flex',
          gap: 20,
          flexWrap: 'wrap',
          alignItems: 'end'
        }}>

          <div>
            <label className="form-label">Filter Risk Category</label>
            <select
              className="form-select"
              style={{ width: 160 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              <option value="HIGH">High Risk</option>
              <option value="MEDIUM">Medium Risk</option>
              <option value="LOW">Low Risk</option>
            </select>
          </div>

          <div style={{ flex: 1, minWidth: 220 }}>
            <label className="form-label">Search Modules</label>
            <input
              type="text"
              className="form-input"
              placeholder="🔍 Search module path or name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label">Medium Threshold</label>
            <input
              type="number"
              className="form-input"
              style={{ width: 130 }}
              min="0"
              max="99"
              value={lowThreshold}
              onChange={(e) => setLowThreshold(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label">High Threshold</label>
            <input
              type="number"
              className="form-input"
              style={{ width: 130 }}
              min="1"
              max="100"
              value={highThreshold}
              onChange={(e) => setHighThreshold(e.target.value)}
            />
          </div>

        </div>

        <p className="page-subtitle" style={{ marginTop: 15 }}>
          Low: Below {lowThreshold} | Medium: {lowThreshold} to below {highThreshold} | High: {highThreshold} and above
        </p>
      </div>

      {/* Prediction Results */}
      <div className="card" style={{
        padding: 22,
        borderRadius: 12
      }}>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20
        }}>
          <div>
            <h3 style={{ fontSize: 19 }}>Prediction Results</h3>
            <p className="page-subtitle" style={{ marginTop: 5 }}>
              Module-level defect probability and risk factors.
            </p>
          </div>

          <span style={{
            padding: '7px 12px',
            borderRadius: 20,
            background: 'rgba(59,130,246,0.12)',
            color: 'var(--accent-blue)',
            fontSize: 12
          }}>
            {filtered.length} Modules
          </span>
        </div>

        {predictions.length === 0 ? (
          <EmptyState
            icon="🎯"
            title="No Predictions Generated"
            message="Run the machine learning inference engine to calculate defect probability across all project modules."
            action={
              <button
                className="btn btn-primary"
                onClick={handleRunPredictions}
                disabled={running}
              >
                Generate Predictions Now
              </button>
            }
          />
        ) : filtered.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: 40,
            color: 'var(--text-muted)'
          }}>
            <div style={{ fontSize: 35, marginBottom: 12 }}>🔍</div>
            <h3>No Matching Modules</h3>
            <p style={{ margin: '10px 0 15px' }}>
              Try changing your search or risk filter.
            </p>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setSearchTerm('');
                setCategoryFilter('ALL');
              }}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Module Path</th>
                  <th>Risk Category</th>
                  <th>Risk Score</th>
                  <th>Defect Probability</th>
                  <th>Risk Explanation</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((p) => {
                  const score = Number(p.risk_score) || 0;

                  const riskColor =
                    p.risk_category === 'HIGH'
                      ? 'var(--accent-red)'
                      : p.risk_category === 'MEDIUM'
                      ? 'var(--accent-yellow)'
                      : 'var(--accent-green)';

                  return (
                    <tr key={p.id}>
                      <td style={{
                        fontFamily: 'monospace',
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        maxWidth: 220,
                        overflowWrap: 'anywhere'
                      }}>
                        {p.module_path || p.module_name}
                      </td>

                      <td>
                        <Badge variant={p.risk_category}>
                          {p.risk_category}
                        </Badge>
                      </td>

                      <td>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10
                        }}>
                          <strong style={{ color: riskColor }}>
                            {score.toFixed(1)}
                          </strong>

                          <div className="progress-bar" style={{
                            width: 65,
                            height: 7,
                            borderRadius: 10
                          }}>
                            <div
                              className="progress-fill"
                              style={{
                                width: `${Math.max(0, Math.min(100, score))}%`,
                                background: riskColor,
                                borderRadius: 10
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td>
                        <strong>{((Number(p.defect_probability) || 0) * 100).toFixed(1)}%</strong>
                      </td>

                      <td style={{
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                        maxWidth: 350,
                        lineHeight: 1.6
                      }}>
                        {p.explanation || 'Analyzed using ML feature weights.'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>

      <p style={{
        textAlign: 'center',
        fontSize: 12,
        color: 'var(--text-muted)',
        marginTop: 25
      }}>
        PredictiveBug • Machine Learning Defect Analysis
      </p>

    </div>
  );
}
