import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { bugsAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';

export default function BugAnalysisPage() {
  const { id } = useParams();
  const [bugs, setBugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [collecting, setCollecting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchBugs = async () => {
    setLoading(true);
    try {
      const res = await bugsAPI.getBugs(id);
      setBugs(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to fetch historical bugs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBugs();
  }, [id]);

  const handleCollectGitHub = async () => {
    setCollecting(true);
    try {
      const res = await bugsAPI.collectFromGitHub(id);
      toast.success(res.data.message || 'Collected bug issues from GitHub!');
      fetchBugs();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to collect bugs from GitHub.');
    } finally {
      setCollecting(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const res = await bugsAPI.upload(id, formData);
      toast.success(res.data.message || 'Historical bugs uploaded from CSV!');
      fetchBugs();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  if (loading) return <LoadingSpinner message="Loading historical bug data..." />;
  if (error) return <ErrorMessage message={error} onRetry={fetchBugs} />;

  const filtered = bugs.filter((b) =>
    b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (b.labels && b.labels.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">🐛 Historical Bug Data & Defect Mining</h1>
          <p className="page-subtitle">Mine defect reports from GitHub Issues and user-provided defect benchmark datasets</p>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button
            className="btn btn-primary"
            onClick={handleCollectGitHub}
            disabled={collecting}
          >
            {collecting ? 'Mining GitHub Issues...' : '🐙 Mine GitHub Bugs'}
          </button>

          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            {uploading ? 'Uploading CSV...' : '📂 Upload Bug CSV'}
            <input
              type="file"
              accept=".csv"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
              disabled={uploading}
            />
          </label>
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          className="form-input"
          placeholder="🔍 Search bugs by title or labels..."
          style={{ maxWidth: 420 }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {bugs.length === 0 ? (
        <EmptyState
          icon="🐛"
          title="No Historical Defect Data"
          message="Collect bug-labeled issues from GitHub or upload a defect CSV (e.g. title, description, module)."
          action={
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={handleCollectGitHub}>
                Mine GitHub Bugs
              </button>
            </div>
          }
        />
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID / #</th>
                  <th>Title</th>
                  <th>Labels</th>
                  <th>Status</th>
                  <th>Source</th>
                  <th>Created</th>
                  <th>Closed</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b.id}>
                    <td>#{b.issue_number || b.id}</td>
                    <td style={{ maxWidth: 400 }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{b.title}</div>
                      {b.description && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {b.description}
                        </div>
                      )}
                    </td>
                    <td>
                      {b.labels ? (
                        <span style={{ fontSize: 11, background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: 4 }}>
                          {b.labels}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <Badge variant={b.state === 'closed' ? 'success' : 'warning'}>
                        {b.state || 'closed'}
                      </Badge>
                    </td>
                    <td>
                      <span className="badge badge-info">{b.source}</span>
                    </td>
                    <td>{b.created_at_github ? new Date(b.created_at_github).toLocaleDateString() : 'N/A'}</td>
                    <td>{b.closed_at_github ? new Date(b.closed_at_github).toLocaleDateString() : 'N/A'}</td>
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
