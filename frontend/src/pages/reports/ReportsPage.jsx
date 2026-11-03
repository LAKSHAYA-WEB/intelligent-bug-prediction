import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { reportsAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';

export default function ReportsPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingCsv, setDownloadingCsv] = useState(false);
  const [error, setError] = useState('');

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await reportsAPI.getReport(id);
      setReport(res.data);
    } catch (err) {
      setError('Failed to compile project quality and defect prediction report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [id]);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const res = await reportsAPI.downloadPdf(id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `predictivebug_report_${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('PDF report downloaded successfully!');
    } catch (err) {
      toast.error('Failed to download PDF report.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadCsv = async () => {
    setDownloadingCsv(true);
    try {
      const res = await reportsAPI.downloadCsv(id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `predictivebug_predictions_${id}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('CSV dataset exported successfully!');
    } catch (err) {
      toast.error('Failed to download CSV export.');
    } finally {
      setDownloadingCsv(false);
    }
  };

  if (loading) return <LoadingSpinner message="Generating quality and bug prediction report..." />;
  if (error) return <ErrorMessage message={error} onRetry={fetchReport} />;

  const p = report?.project;
  const r = report?.repository;
  const s = report?.metrics_summary;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">📄 Project Quality & Bug Prediction Report</h1>
          <p className="page-subtitle">Formal audit report, risk classifications, and prioritized quality assurance targets</p>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button
            className="btn btn-secondary"
            onClick={handleDownloadCsv}
            disabled={downloadingCsv}
          >
            {downloadingCsv ? 'Exporting...' : '📊 Export CSV Data'}
          </button>
          <button
            className="btn btn-primary"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
          >
            {downloadingPdf ? 'Compiling PDF...' : '📑 Download PDF Report'}
          </button>
        </div>
      </div>

      {/* Project Overview Card */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
              {p?.name}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, maxWidth: 600 }}>
              {p?.description || 'Software repository analyzed via PredictiveBug ML Engine.'}
            </p>
            {r && (
              <div style={{ marginTop: 10, fontSize: 13 }}>
                Repository: <b>{r.full_name}</b> ({r.language || 'Various'}) | Branch: <b>{r.default_branch}</b>
              </div>
            )}
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Report Timestamp</div>
            <div style={{ fontWeight: 600, marginTop: 2 }}>{new Date(report.generated_at).toLocaleString()}</div>
            <div style={{ marginTop: 6 }}>
              <Badge variant={p?.status === 'analyzed' ? 'success' : 'info'}>
                {p?.status?.toUpperCase()}
              </Badge>
            </div>
          </div>
        </div>

        {/* Summary Numbers */}
        <div className="grid-4" style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border-color)' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Commits Analyzed</div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{s?.total_commits}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Modules Inspected</div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{s?.total_modules}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>High-Risk Modules</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--accent-red)', marginTop: 4 }}>
              {s?.high_risk}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Active ML Algorithm</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--accent-blue)', marginTop: 4 }}>
              {report.active_model?.name?.toUpperCase() || 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {/* Predictions Section */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Defect Probability Rankings (Top 10)</div>
            <div className="card-subtitle">Predicted likelihood of defect presence based on trained weights</div>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Module Path</th>
                <th>Risk Category</th>
                <th>Risk Score</th>
                <th>Probability</th>
                <th>Explanation</th>
              </tr>
            </thead>
            <tbody>
              {report.predictions?.slice(0, 10).map((pred, i) => (
                <tr key={i}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{pred.module_path}</td>
                  <td><Badge variant={pred.risk_category}>{pred.risk_category}</Badge></td>
                  <td><b>{pred.risk_score.toFixed(1)}</b></td>
                  <td>{(pred.defect_probability * 100).toFixed(1)}%</td>
                  <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{pred.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recommended Testing Strategy */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Recommended Quality Assurance Execution Sequence</div>
            <div className="card-subtitle">Testing priorities ordered by predicted risk and dependency impact</div>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Target Module</th>
                <th>Priority</th>
                <th>Suggested Testing Level</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {report.testing_recommendations?.slice(0, 10).map((rec, i) => (
                <tr key={i}>
                  <td><b>#{rec.order}</b></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{rec.module_path}</td>
                  <td><Badge variant={rec.priority}>{rec.priority}</Badge></td>
                  <td>{rec.type}</td>
                  <td>
                    <Badge variant={rec.status === 'completed' ? 'success' : 'warning'}>
                      {rec.status.toUpperCase()}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
