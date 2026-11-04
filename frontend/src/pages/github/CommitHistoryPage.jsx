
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
    setError('');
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

  const totalFiles = commits.reduce((sum, c) => sum + (Number(c.files_changed_count) || 0), 0);
  const totalAdditions = commits.reduce((sum, c) => sum + (Number(c.additions) || 0), 0);
  const totalDeletions = commits.reduce((sum, c) => sum + (Number(c.deletions) || 0), 0);

  const cardStyle = {
    padding: 20,
    borderRadius: 12,
    border: '1px solid var(--border-color)',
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
            PREDICTIVEBUG / GITHUB ANALYTICS
          </p>

          <h1 className="page-title">Commit History</h1>

          <p className="page-subtitle">
            Track code changes, developer contributions and repository activity.
          </p>

          {project?.name && (
            <p style={{
              marginTop: 10,
              fontSize: 13,
              color: 'var(--text-muted)'
            }}>
              📦 Project: <strong>{project.name}</strong>
            </p>
          )}
        </div>

        <Link to={`/projects/${id}/github`} className="btn btn-primary">
          ⚡ Sync New Commits
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid-4" style={{ gap: 16, marginBottom: 25 }}>

        <div className="card" style={cardStyle}>
          <div style={{ fontSize: 25, marginBottom: 10 }}>📝</div>
          <p className="page-subtitle">Commits Loaded</p>
          <h2 style={{ fontSize: 27, marginTop: 6 }}>{commits.length}</h2>
        </div>

        <div className="card" style={cardStyle}>
          <div style={{ fontSize: 25, marginBottom: 10 }}>📂</div>
          <p className="page-subtitle">Files Changed</p>
          <h2 style={{ fontSize: 27, marginTop: 6 }}>{totalFiles}</h2>
        </div>

        <div className="card" style={cardStyle}>
          <div style={{ fontSize: 25, marginBottom: 10 }}>🟢</div>
          <p className="page-subtitle">Lines Added</p>
          <h2 style={{
            fontSize: 27,
            marginTop: 6,
            color: 'var(--accent-green)'
          }}>
            +{totalAdditions}
          </h2>
        </div>

        <div className="card" style={cardStyle}>
          <div style={{ fontSize: 25, marginBottom: 10 }}>🔴</div>
          <p className="page-subtitle">Lines Deleted</p>
          <h2 style={{
            fontSize: 27,
            marginTop: 6,
            color: 'var(--accent-red)'
          }}>
            -{totalDeletions}
          </h2>
        </div>

      </div>

      {/* Search */}
      <div className="card" style={{ padding: 20, marginBottom: 25 }}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>
          Search Commit History
        </h3>

        <input
          type="text"
          className="form-input"
          placeholder="🔍 Search by message, author or commit SHA..."
          style={{ width: '100%', maxWidth: 550 }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <p className="page-subtitle" style={{ marginTop: 10 }}>
          Showing {filtered.length} of {commits.length} commits on this page
        </p>
      </div>

      {/* Commit Table */}
      <div className="card" style={{
        padding: 20,
        borderRadius: 12,
        border: '1px solid var(--border-color)'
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
            <h2 style={{ fontSize: 19 }}>Repository Activity</h2>
            <p className="page-subtitle" style={{ marginTop: 5 }}>
              Detailed commit records and code churn.
            </p>
          </div>

          <span style={{
            fontSize: 12,
            padding: '7px 12px',
            borderRadius: 20,
            background: 'rgba(59,130,246,0.12)',
            color: 'var(--accent-blue)'
          }}>
            Page {page}
          </span>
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
        ) : filtered.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: 40,
            color: 'var(--text-muted)'
          }}>
            <div style={{ fontSize: 35, marginBottom: 12 }}>🔍</div>
            <h3>No Matching Commits</h3>
            <p style={{ marginTop: 8 }}>
              Try another search term.
            </p>
            <button
              className="btn btn-secondary"
              style={{ marginTop: 15 }}
              onClick={() => setSearchTerm('')}
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Commit SHA</th>
                  <th>Commit Message</th>
                  <th>Author</th>
                  <th>Date</th>
                  <th>Files</th>
                  <th>Code Churn</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((c) => {
                  const githubCommitUrl = repo?.github_url
                    ? `${repo.github_url}/commit/${c.sha}`
                    : null;

                  return (
                    <tr key={c.id}>
                      <td style={{
                        fontFamily: 'monospace',
                        fontSize: 12
                      }}>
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

                      <td style={{
                        maxWidth: 300,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {c.message || 'No commit message'}
                      </td>

                      <td>
                        <div style={{
                          fontWeight: 600,
                          color: 'var(--text-primary)'
                        }}>
                          {c.author_name || 'Unknown'}
                        </div>

                        <div style={{
                          fontSize: 11,
                          color: 'var(--text-muted)',
                          marginTop: 4
                        }}>
                          {c.author_email || 'No email'}
                        </div>
                      </td>

                      <td style={{ fontSize: 12 }}>
                        {c.committed_at
                          ? new Date(c.committed_at).toLocaleString()
                          : 'N/A'}
                      </td>

                      <td>{c.files_changed_count ?? 0}</td>

                      <td>
                        <span style={{
                          color: 'var(--accent-green)',
                          fontWeight: 700
                        }}>
                          +{c.additions ?? 0}
                        </span>
                        {' '}
                        <span style={{
                          color: 'var(--accent-red)',
                          fontWeight: 700
                        }}>
                          -{c.deletions ?? 0}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {commits.length > 0 && (
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginTop: 22,
            paddingTop: 18,
            borderTop: '1px solid var(--border-color)'
          }}>
            <span className="page-subtitle">
              Page {page} • {filtered.length} matching commits
            </span>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="btn btn-sm btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                ← Previous
              </button>

              <button
                className="btn btn-sm btn-primary"
                onClick={() => setPage(page + 1)}
              >
                Next →
              </button>
            </div>
          </div>
        )}

      </div>

      <p style={{
        textAlign: 'center',
        fontSize: 12,
        color: 'var(--text-muted)',
        marginTop: 25
      }}>
        PredictiveBug • GitHub Commit Analytics
      </p>

    </div>
  );
}
