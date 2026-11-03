import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';

export default function FeatureAnalysisPage() {
  const { id } = useParams();
  const [features, setFeatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchFeatures = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/features/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('predictivebug_token')}` },
      });
      const data = await res.json();
      setFeatures(data);
    } catch (err) {
      setError('Failed to fetch extracted feature vectors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeatures();
  }, [id]);

  const handleExtract = async () => {
    setExtracting(true);
    try {
      const res = await fetch(`/api/features/${id}/extract`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('predictivebug_token')}` },
      });
      const data = await res.json();
      toast.success(data.message || 'Feature vectors extracted successfully!');
      fetchFeatures();
    } catch (err) {
      toast.error('Failed to extract features.');
    } finally {
      setExtracting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading extracted ML feature vectors..." />;
  if (error) return <ErrorMessage message={error} onRetry={fetchFeatures} />;

  const filtered = features.filter((f) =>
    f.module_path.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.module_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">🔬 Feature Engineering & Dataset Formulation</h1>
          <p className="page-subtitle">Standardized module-level feature vectors engineered for supervised machine learning</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={handleExtract} disabled={extracting}>
            {extracting ? 'Extracting Features...' : '⚡ Extract / Refresh Features'}
          </button>
          <Link to={`/projects/${id}/training`} className="btn btn-secondary">
            Go to Model Training →
          </Link>
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          className="form-input"
          placeholder="🔍 Search features by module..."
          style={{ maxWidth: 420 }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {features.length === 0 ? (
        <EmptyState
          icon="🔬"
          title="No Features Formulated Yet"
          message="Run feature extraction to construct the module training matrix from repository metrics and defect history."
          action={
            <button className="btn btn-primary" onClick={handleExtract}>
              Extract Feature Vectors Now
            </button>
          }
        />
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Module</th>
                  <th>LOC</th>
                  <th>Cyclomatic Complexity</th>
                  <th>Commits</th>
                  <th>Code Churn</th>
                  <th>Contributors</th>
                  <th>Mod Frequency</th>
                  <th>Past Defects</th>
                  <th>Recent Activity</th>
                  <th>Defect Label</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((f) => (
                  <tr key={f.module_id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-primary)' }}>
                      {f.module_path}
                    </td>
                    <td>{f.loc}</td>
                    <td>{f.cyclomatic_complexity.toFixed(1)}</td>
                    <td>{f.commit_count}</td>
                    <td>{f.code_churn}</td>
                    <td>{f.contributor_count}</td>
                    <td>{f.modification_frequency}</td>
                    <td>{f.historical_defect_count}</td>
                    <td>{f.recent_change_activity.toFixed(3)}</td>
                    <td>
                      <Badge variant={f.is_defective ? 'high' : 'low'}>
                        {f.is_defective ? 'DEFECTIVE' : 'CLEAN'}
                      </Badge>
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
