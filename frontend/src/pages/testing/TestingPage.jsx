import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { testingAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';

export default function TestingPage() {
  const { id } = useParams();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Test recording modal
  const [activeModalRec, setActiveModalRec] = useState(null);
  const [resultForm, setResultForm] = useState({
    tester_name: '',
    result_status: 'passed',
    defects_found: 0,
    notes: '',
  });

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await testingAPI.getRecommendations(id);
      setRecommendations(res.data);
    } catch (err) {
      setError('Failed to fetch intelligent testing recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [id]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await testingAPI.generate(id);
      toast.success(res.data.message || 'Test recommendations prioritized successfully!');
      fetchRecommendations();
    } catch (err) {
      toast.error('Failed to generate testing recommendations.');
    } finally {
      setGenerating(false);
    }
  };

  const handleStatusChange = async (recId, newStatus) => {
    try {
      await testingAPI.updateStatus(recId, { status: newStatus });
      toast.success(`Status updated to ${newStatus}`);
      fetchRecommendations();
    } catch (err) {
      toast.error('Failed to update testing status.');
    }
  };

  const handleRecordResultSubmit = async (e) => {
    e.preventDefault();
    if (!activeModalRec) return;

    try {
      await testingAPI.addResult({
        recommendation_id: activeModalRec.id,
        tester_name: resultForm.tester_name || 'QA Engineer',
        result_status: resultForm.result_status,
        defects_found: Number(resultForm.defects_found),
        notes: resultForm.notes,
      });
      toast.success('Test execution result saved successfully!');
      setActiveModalRec(null);
      setResultForm({ tester_name: '', result_status: 'passed', defects_found: 0, notes: '' });
      fetchRecommendations();
    } catch (err) {
      toast.error('Failed to record testing outcome.');
    }
  };

  if (loading) return <LoadingSpinner message="Calculating optimal testing priorities..." />;
  if (error) return <ErrorMessage message={error} onRetry={fetchRecommendations} />;

  const filtered = recommendations.filter((r) =>
    statusFilter === 'ALL' || r.status === statusFilter
  );

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">✅ Intelligent Risk-Based Testing Prioritization</h1>
          <p className="page-subtitle">Ranked test execution plan driven by predicted bug probability and structural impact</p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
            {generating ? 'Re-computing Strategy...' : '⚡ Re-generate Priorities'}
          </button>
          <Link to={`/projects/${id}/reports`} className="btn btn-secondary">
            Reports & Export →
          </Link>
        </div>
      </div>

      {/* Filter by Status */}
      <div className="card" style={{ marginBottom: 20, padding: 14 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>Filter by Status:</span>
          {['ALL', 'pending', 'in_progress', 'completed'].map((st) => (
            <button
              key={st}
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'ALL' ? 'All Tests' : st.replace('_', ' ').toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {recommendations.length === 0 ? (
        <EmptyState
          icon="✅"
          title="No Testing Plan Generated"
          message="Generate risk-based testing priorities based on predicted defect likelihood and module dependencies."
          action={
            <button className="btn btn-primary" onClick={handleGenerate}>
              Generate Intelligent Testing Plan
            </button>
          }
        />
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Module</th>
                  <th>Priority Tier</th>
                  <th>Priority Score</th>
                  <th>Recommended Strategy</th>
                  <th>Rationale & Churn Drivers</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{
                        width: 28, height: 28,
                        background: r.priority === 'HIGH' ? 'var(--accent-red-light)' : 'var(--bg-secondary)',
                        color: r.priority === 'HIGH' ? 'var(--accent-red)' : 'var(--text-primary)',
                        borderRadius: '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: 12
                      }}>
                        {r.testing_order}
                      </div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {r.module_path}
                    </td>
                    <td>
                      <Badge variant={r.priority}>{r.priority}</Badge>
                    </td>
                    <td><b>{r.priority_score.toFixed(1)}</b> / 100</td>
                    <td style={{ fontSize: 13 }}>{r.recommendation_type}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 300 }}>
                      {r.explanation}
                    </td>
                    <td>
                      <select
                        className="form-select"
                        style={{ padding: '4px 8px', fontSize: 12 }}
                        value={r.status}
                        onChange={(e) => handleStatusChange(r.id, e.target.value)}
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="skipped">Skipped</option>
                      </select>
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => setActiveModalRec(r)}
                      >
                        Log Result
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Test Result Modal */}
      {activeModalRec && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000,
          padding: 20,
        }}>
          <div className="card" style={{ maxWidth: 500, width: '100%', background: 'var(--bg-card)' }}>
            <div className="card-header">
              <div>
                <div className="card-title">Record Test Result</div>
                <div className="card-subtitle">{activeModalRec.module_path}</div>
              </div>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => setActiveModalRec(null)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordResultSubmit}>
              <div className="form-group">
                <label className="form-label">Tester Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Jane Doe (QA)"
                  value={resultForm.tester_name}
                  onChange={(e) => setResultForm({ ...resultForm, tester_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Execution Result *</label>
                <select
                  className="form-select"
                  value={resultForm.result_status}
                  onChange={(e) => setResultForm({ ...resultForm, result_status: e.target.value })}
                  required
                >
                  <option value="passed">Passed (No Defects Found)</option>
                  <option value="failed">Failed (Defects Discovered)</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Number of Defects Detected</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={resultForm.defects_found}
                  onChange={(e) => setResultForm({ ...resultForm, defects_found: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Notes & Observations</label>
                <textarea
                  className="form-textarea"
                  placeholder="Details regarding failure cases, stack traces, or testing notes..."
                  value={resultForm.notes}
                  onChange={(e) => setResultForm({ ...resultForm, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setActiveModalRec(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  ✓ Save Test Execution Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
