import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { mlAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Badge from '../../components/common/Badge';
import StatCard from '../../components/common/StatCard';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';

export default function RiskAnalysisPage() {
  const { id } = useParams();
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPredictions = async () => {
    setLoading(true);
    try {
      const res = await mlAPI.getPredictions(id);
      setPredictions(res.data);
    } catch (err) {
      setError('Failed to load risk analysis.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPredictions();
  }, [id]);

  if (loading) return <LoadingSpinner message="Calculating risk stratification..." />;
  if (error) return <ErrorMessage message={error} onRetry={fetchPredictions} />;

  const highRisk = predictions.filter((p) => p.risk_category === 'HIGH');
  const mediumRisk = predictions.filter((p) => p.risk_category === 'MEDIUM');
  const lowRisk = predictions.filter((p) => p.risk_category === 'LOW');

  const pieData = [
    { name: 'High Risk (Score 70-100)', value: highRisk.length, color: '#ef4444' },
    { name: 'Medium Risk (Score 40-69)', value: mediumRisk.length, color: '#f59e0b' },
    { name: 'Low Risk (Score 0-39)', value: lowRisk.length, color: '#22c55e' },
  ].filter((d) => d.value > 0);

  const top10Risky = [...predictions]
    .sort((a, b) => b.risk_score - a.risk_score)
    .slice(0, 10);

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">⚠️ Module Risk Classification & Severity Stratification</h1>
          <p className="page-subtitle">Categorical risk segregation to guide quality assurance and code review focus</p>
        </div>
        <Link to={`/projects/${id}/impact`} className="btn btn-primary">
          Impact Propagation →
        </Link>
      </div>

      <div className="grid-3" style={{ marginBottom: 24 }}>
        <StatCard icon="🔴" label="High Risk Modules (>=70)" value={highRisk.length} color="red" />
        <StatCard icon="🟡" label="Medium Risk Modules (40-69)" value={mediumRisk.length} color="yellow" />
        <StatCard icon="🟢" label="Low Risk Modules (<40)" value={lowRisk.length} color="green" />
      </div>

      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Risk Proportion</div>
              <div className="card-subtitle">Distribution of software components by risk tier</div>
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
                    label={({ name, value }) => `${value}`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`p-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No risk predictions generated yet.
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Top 10 High-Risk Modules</div>
              <div className="card-subtitle">Modules most urgently in need of targeted testing</div>
            </div>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top10Risky.map((p) => ({
                  name: p.module_name.length > 12 ? p.module_name.slice(0, 10) + '..' : p.module_name,
                  score: p.risk_score,
                }))}
                margin={{ top: 10, right: 30, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3150" />
                <XAxis dataKey="name" stroke="#9aa0c7" angle={-15} textAnchor="end" />
                <YAxis stroke="#9aa0c7" domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#1e2235', borderColor: '#2d3150' }} />
                <Bar dataKey="score" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Critical High Risk Modules Table */}
      {highRisk.length > 0 && (
        <div className="card" style={{ marginBottom: 24, borderLeft: '4px solid var(--accent-red)' }}>
          <div className="card-header">
            <div className="card-title" style={{ color: 'var(--accent-red)' }}>
              🚨 Critical Attention Required ({highRisk.length} High-Risk Modules)
            </div>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Module Path</th>
                  <th>Risk Score</th>
                  <th>Defect Likelihood</th>
                  <th>Drivers</th>
                </tr>
              </thead>
              <tbody>
                {highRisk.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {p.module_path}
                    </td>
                    <td style={{ color: 'var(--accent-red)', fontWeight: 700 }}>{p.risk_score.toFixed(1)}</td>
                    <td>{(p.defect_probability * 100).toFixed(1)}%</td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{p.explanation}</td>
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
