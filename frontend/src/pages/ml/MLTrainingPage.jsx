import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { mlAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

export default function MLTrainingPage() {
  const { id } = useParams();
  const [algorithm, setAlgorithm] = useState('auto');
  const [modelPerf, setModelPerf] = useState(null);
  const [training, setTraining] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastTrainResult, setLastTrainResult] = useState(null);

  const fetchPerformance = async () => {
    setLoading(true);
    try {
      const res = await mlAPI.getModelPerformance(id);
      setModelPerf(res.data);
    } catch (err) {
      setError('Failed to fetch model performance.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerformance();
  }, [id]);

  const handleTrain = async () => {
    setTraining(true);
    setError('');
    try {
      const res = await mlAPI.train(id, { algorithm });
      setLastTrainResult(res.data);
      toast.success(res.data.message || 'Model trained successfully!');
      fetchPerformance();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Training failed.');
      setError(err.response?.data?.detail || 'Training failed.');
    } finally {
      setTraining(false);
    }
  };

  if (loading) return <LoadingSpinner message="Checking trained machine learning models..." />;

  const fiData = modelPerf?.feature_importance
    ? Object.entries(modelPerf.feature_importance).map(([k, v]) => ({
        feature: k.replace(/_/g, ' '),
        importance: Number(v),
      })).sort((a, b) => b.importance - a.importance)
    : [];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">🤖 Machine Learning Model Training & Evaluation</h1>
          <p className="page-subtitle">Train, evaluate, and select optimal bug prediction classifiers</p>
        </div>
        <Link to={`/projects/${id}/predictions`} className="btn btn-secondary">
          Run Predictions →
        </Link>
      </div>

      {/* Train Controller Card */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Train Defect Prediction Model</div>
            <div className="card-subtitle">Select classifier algorithm and train on repository feature matrices</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 260 }}>
            <label className="form-label">Algorithm Selection</label>
            <select
              className="form-select"
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value)}
            >
              <option value="auto">Auto (Evaluate All & Pick Best F1-Score)</option>
              <option value="random_forest">Random Forest Classifier</option>
              <option value="gradient_boosting">Gradient Boosting Classifier</option>
              <option value="decision_tree">Decision Tree Classifier</option>
              <option value="logistic_regression">Logistic Regression (Balanced)</option>
            </select>
          </div>

          <button
            className="btn btn-primary"
            onClick={handleTrain}
            disabled={training}
          >
            {training ? (
              <>
                <span className="spinner" style={{ width: 16, height: 16 }}></span>
                Training & Cross-Validating...
              </>
            ) : (
              '⚡ Train Model Now'
            )}
          </button>
        </div>

        {lastTrainResult?.warning && (
          <div className="alert alert-warning" style={{ marginTop: 20 }}>
            ℹ️ {lastTrainResult.warning}
          </div>
        )}
      </div>

      {/* Active Model Performance Card */}
      {modelPerf && modelPerf.has_model !== false ? (
        <div>
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="card-title">Active Model: {modelPerf.model_name?.toUpperCase()}</div>
                  <Badge variant={modelPerf.data_source === 'real' ? 'success' : 'warning'}>
                    {modelPerf.data_source === 'real' ? 'REAL REPOSITORY DATA' : 'DEMO BENCHMARK DATA'}
                  </Badge>
                </div>
                <div className="card-subtitle">
                  Trained on {modelPerf.training_samples} samples at {modelPerf.trained_at ? new Date(modelPerf.trained_at).toLocaleString() : 'N/A'}
                </div>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid-4" style={{ marginBottom: 20 }}>
              <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 8 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Accuracy</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent-blue)', marginTop: 4 }}>
                  {modelPerf.accuracy ? `${(modelPerf.accuracy * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>

              <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 8 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Precision</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent-green)', marginTop: 4 }}>
                  {modelPerf.precision_score ? `${(modelPerf.precision_score * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>

              <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 8 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Recall</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent-yellow)', marginTop: 4 }}>
                  {modelPerf.recall_score ? `${(modelPerf.recall_score * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>

              <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 8 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>F1-Score</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent-purple)', marginTop: 4 }}>
                  {modelPerf.f1_score ? `${(modelPerf.f1_score * 100).toFixed(1)}%` : 'N/A'}
                </div>
              </div>
            </div>

            {/* Confusion Matrix */}
            {modelPerf.confusion_matrix && (
              <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Confusion Matrix (Test Evaluation):</div>
                <div style={{ display: 'inline-block', background: 'var(--bg-secondary)', padding: 16, borderRadius: 8 }}>
                  <table style={{ textAlign: 'center' }}>
                    <thead>
                      <tr>
                        <th></th>
                        <th>Pred: Non-Defective</th>
                        <th>Pred: Defective</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ fontWeight: 600 }}>Actual: Non-Defective</td>
                        <td style={{ color: 'var(--accent-green)', fontWeight: 700, padding: '8px 20px' }}>
                          {modelPerf.confusion_matrix[0]?.[0] ?? 0}
                        </td>
                        <td style={{ color: 'var(--accent-red)', fontWeight: 700, padding: '8px 20px' }}>
                          {modelPerf.confusion_matrix[0]?.[1] ?? 0}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 600 }}>Actual: Defective</td>
                        <td style={{ color: 'var(--accent-red)', fontWeight: 700, padding: '8px 20px' }}>
                          {modelPerf.confusion_matrix[1]?.[0] ?? 0}
                        </td>
                        <td style={{ color: 'var(--accent-green)', fontWeight: 700, padding: '8px 20px' }}>
                          {modelPerf.confusion_matrix[1]?.[1] ?? 0}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Feature Importance Chart */}
          {fiData.length > 0 && (
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Feature Importance Weights</div>
                  <div className="card-subtitle">Influence of code metrics on defect probability determination</div>
                </div>
              </div>
              <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fiData} layout="vertical" margin={{ top: 10, right: 30, left: 100, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3150" />
                    <XAxis type="number" stroke="#9aa0c7" />
                    <YAxis dataKey="feature" type="category" stroke="#9aa0c7" />
                    <Tooltip contentStyle={{ backgroundColor: '#1e2235', borderColor: '#2d3150' }} />
                    <Bar dataKey="importance" fill="#a855f7" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🤖</div>
          <h3>No Machine Learning Model Trained</h3>
          <p style={{ marginTop: 6, maxWidth: 500, margin: '6px auto 20px' }}>
            Click "Train Model Now" above to evaluate classification algorithms against your repository features and save the optimal model.
          </p>
        </div>
      )}
    </div>
  );
}
