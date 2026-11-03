import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { githubAPI, projectsAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';

export default function CommitHistoryPage() {
  const { id } = useParams();
  const [commits, setCommits] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, pRes] = await Promise.all([
        githubAPI.getCommits(id, { page, per_page: 50 }),
        projectsAPI.getById(id),
      ]);
      setCommits(cRes.data);
      setProject(pRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to fetch commit history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id, page]);

  if (loading) return <LoadingSpinner message="Loading commit history..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadData} />;

  const filtered = commits.filter((c) =>
    (c.message && c.message.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (c.author_name && c.author_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (c.sha && c.sha.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const repo = project?.repository;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">📝 Commit History & Code Churn</h1>
          <p className="page-subtitle">Track individual changes, file churn, and developer contributions</p>
        </div>
        <Link to={`/projects/${id}/github`} className="btn btn-secondary">
          ⚡ Sync New Commits
        </Link>
      </div>

      <div style={{ marginBottom: 20 }}>
        <input
          type="text"
          className="form-input"
          placeholder="🔍 Filter by commit message, author, or SHA..."
          style={{ maxWidth: 420 }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {commits.length === 0 ? (
        <EmptyState
          icon="📝"
          title="No Commits Collected"
          message="Synchronize your connected GitHub repository to start collecting commit history."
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
                  <th>SHA</th>
                  <th>Commit Message</th>
                  <th>Author</th>
                  <th>Committed At</th>
                  <th>Files</th>
                  <th>Churn (+ / -)</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const githubCommitUrl = repo?.github_url ? `${repo.github_url}/commit/${c.sha}` : null;
                  return (
                    <tr key={c.id}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>
                        {githubCommitUrl ? (
                          <a
                            href={githubCommitUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: 'var(--accent-blue)' }}
                          >
                            {c.sha.slice(0, 8)} ↗
                          </a>
                        ) : (
                          c.sha.slice(0, 8)
                        )}
                      </td>
                      <td style={{ maxWidth: 350, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.message || 'No commit message'}
                      </td>
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{c.author_name || 'Unknown'}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.author_email}</div>
                      </td>
                      <td>{c.committed_at ? new Date(c.committed_at).toLocaleString() : 'N/A'}</td>
                      <td>{c.files_changed_count} files</td>
                      <td>
                        <span style={{ color: 'var(--accent-green)', fontWeight: 600 }}>+{c.additions}</span>{' '}
                        <span style={{ color: 'var(--accent-red)', fontWeight: 600 }}>-{c.deletions}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Showing {filtered.length} commits on page {page}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn-sm btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
