import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectsAPI, githubAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';

export default function GitHubIntegrationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [githubUrl, setGithubUrl] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [maxCommits, setMaxCommits] = useState(200);

  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProject = async () => {
    setLoading(true);
    try {
      const res = await projectsAPI.getById(id);
      setProject(res.data);
      if (res.data.repository?.github_url) {
        setGithubUrl(res.data.repository.github_url);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load project.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [id]);

  const handleValidate = async () => {
    if (!githubUrl.trim()) {
      toast.error('Please enter a GitHub repository URL.');
      return;
    }
    setValidating(true);
    setValidationResult(null);
    try {
      const res = await githubAPI.validate({ github_url: githubUrl.trim() });
      setValidationResult(res.data);
      if (res.data.valid) {
        toast.success('Repository verified successfully!');
      } else {
        toast.error(res.data.message || 'Validation failed.');
      }
    } catch (err) {
      toast.error('Validation request failed.');
    } finally {
      setValidating(false);
    }
  };

  const handleConnect = async (e) => {
    e.preventDefault();
    if (!githubUrl.trim()) return;

    setConnecting(true);
    try {
      await githubAPI.connect(id, {
        github_url: githubUrl.trim(),
        github_token: githubToken.trim() || null,
      });
      toast.success('GitHub repository connected!');
      loadProject();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Connection failed.');
    } finally {
      setConnecting(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await githubAPI.sync(id, { max_commits: Number(maxCommits) });
      toast.success(res.data.message || 'Sync completed successfully!');
      loadProject();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Synchronization failed.');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading GitHub integration..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadProject} />;

  const repo = project?.repository;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">🔗 GitHub Repository Integration</h1>
        <p className="page-subtitle">Connect, validate, and synchronize commit history and changed files</p>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Connection Form */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Connect GitHub Repository</div>
              <div className="card-subtitle">Public or authorized private repository URL</div>
            </div>
          </div>

          <form onSubmit={handleConnect}>
            <div className="form-group">
              <label className="form-label">Repository URL *</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://github.com/owner/repository"
                  value={githubUrl}
                  onChange={(e) => {
                    setGithubUrl(e.target.value);
                    setValidationResult(null);
                  }}
                  required
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleValidate}
                  disabled={validating}
                >
                  {validating ? 'Checking...' : 'Verify'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Personal Access Token (PAT) - Optional</label>
              <input
                type="password"
                className="form-input"
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                value={githubToken}
                onChange={(e) => setGithubToken(e.target.value)}
              />
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                Required only for private repositories or to prevent GitHub rate limiting.
              </div>
            </div>

            {/* Validation Feedback */}
            {validationResult && (
              <div
                className={`alert ${validationResult.valid ? 'alert-success' : 'alert-error'}`}
                style={{ marginBottom: 16 }}
              >
                {validationResult.valid ? (
                  <div>
                    <b>✓ Repository Verified:</b> {validationResult.full_name} ({validationResult.primary_language || 'Other'})
                    <br />
                    <span style={{ fontSize: 11 }}>Branch: {validationResult.default_branch} | Stars: ⭐ {validationResult.stars}</span>
                  </div>
                ) : (
                  <div>
                    <b>✕ Validation Error:</b> {validationResult.message}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={connecting}
            >
              {connecting ? <><span className="spinner" style={{ width: 16, height: 16 }}></span> Connecting...</> : '✓ Connect Repository'}
            </button>
          </form>
        </div>

        {/* Sync Status Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Repository Synchronization</div>
              <div className="card-subtitle">Fetch commits and analyze changed modules</div>
            </div>
            {repo && (
              <Badge variant={repo.total_commits_collected > 0 ? 'success' : 'warning'}>
                {repo.total_commits_collected} Commits
              </Badge>
            )}
          </div>

          {repo ? (
            <div>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--accent-blue)' }}>
                  {repo.full_name}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                  Default Branch: <b>{repo.default_branch}</b> | Language: <b>{repo.primary_language || 'Various'}</b>
                </div>
              </div>

              <div style={{ background: 'var(--bg-secondary)', padding: 14, borderRadius: 8, marginBottom: 20, fontSize: 13 }}>
                <div>Total commits stored: <b>{repo.total_commits_collected}</b></div>
                <div style={{ marginTop: 4 }}>
                  Last synchronized: <b>{repo.last_synced_at ? new Date(repo.last_synced_at).toLocaleString() : 'Not yet synced'}</b>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Max Commits to Collect</label>
                <select
                  className="form-select"
                  value={maxCommits}
                  onChange={(e) => setMaxCommits(e.target.value)}
                >
                  <option value={50}>50 Commits (Fast)</option>
                  <option value={100}>100 Commits (Recommended)</option>
                  <option value={200}>200 Commits (Deep History)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={handleSync}
                  disabled={syncing}
                >
                  {syncing ? (
                    <>
                      <span className="spinner" style={{ width: 16, height: 16 }}></span>
                      Collecting Commits & Files...
                    </>
                  ) : (
                    '⚡ Sync Repository Now'
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate(`/projects/${id}/commits`)}
                >
                  View Commits →
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>⏳</div>
              <p>Connect a GitHub repository to enable commit synchronization and metrics calculation.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
