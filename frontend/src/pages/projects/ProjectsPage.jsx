
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { projectsAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await projectsAPI.getAll();
      setProjects(res.data);
    } catch (err) {
      toast.error('Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleDelete = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!window.confirm('Are you sure you want to delete this project and all associated analysis data?')) {
      return;
    }

    try {
      await projectsAPI.delete(id);
      toast.success('Project deleted successfully.');
      fetchProjects();
    } catch (err) {
      toast.error('Failed to delete project.');
    }
  };

  const filtered = projects.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading) return <LoadingSpinner message="Loading your projects..." />;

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
            PREDICTIVEBUG / WORKSPACE
          </p>
          <h1 className="page-title">Project Management</h1>
          <p className="page-subtitle">
            Manage repositories, analyze commits and monitor software defects.
          </p>
        </div>

        <Link to="/projects/create" className="btn btn-primary">
          + New Project
        </Link>
      </div>

      {/* Project Summary */}
      <div className="grid-3" style={{ gap: 16, marginBottom: 25 }}>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 25, marginBottom: 8 }}>📁</div>
          <p className="page-subtitle">Total Projects</p>
          <h2 style={{ fontSize: 27, marginTop: 5 }}>{projects.length}</h2>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 25, marginBottom: 8 }}>✅</div>
          <p className="page-subtitle">Analyzed Projects</p>
          <h2 style={{ fontSize: 27, marginTop: 5 }}>
            {projects.filter(p => p.status === 'analyzed').length}
          </h2>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 25, marginBottom: 8 }}>⚠️</div>
          <p className="page-subtitle">Pending / Other</p>
          <h2 style={{ fontSize: 27, marginTop: 5 }}>
            {projects.filter(p => p.status !== 'analyzed').length}
          </h2>
        </div>
      </div>

      {/* Search */}
      <div className="card" style={{ marginBottom: 25, padding: 20 }}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>
          Find Your Projects
        </h3>

        <input
          type="text"
          className="form-input"
          placeholder="🔍 Search by project name or description..."
          style={{ width: '100%', maxWidth: 550 }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <p className="page-subtitle" style={{ marginTop: 10 }}>
          Showing {filtered.length} of {projects.length} projects
        </p>
      </div>

      {/* Project List */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 18
      }}>
        <h2 style={{ fontSize: 19 }}>Your Projects</h2>
        <span className="page-subtitle">{filtered.length} results</span>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon="📁"
          title="No Projects Created Yet"
          message="Get started by creating a project and connecting a GitHub repository."
          action={
            <Link to="/projects/create" className="btn btn-primary">
              + Create First Project
            </Link>
          }
        />
      ) : filtered.length === 0 ? (
        <div className="card" style={{
          textAlign: 'center',
          padding: 45
        }}>
          <div style={{ fontSize: 35, marginBottom: 12 }}>🔎</div>
          <h3>No Projects Found</h3>
          <p className="page-subtitle" style={{ margin: '10px 0 18px' }}>
            No projects match "{searchTerm}".
          </p>
          <button
            className="btn btn-secondary"
            onClick={() => setSearchTerm('')}
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="grid-3" style={{ gap: 20 }}>
          {filtered.map((p) => (
            <div
              key={p.id}
              className="card"
              style={{
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                padding: 22,
                borderRadius: 14,
                border: '1px solid var(--border-color)',
                transition: 'transform 0.2s ease'
              }}
              onClick={() => navigate(`/projects/${p.id}`)}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 18
              }}>
                <div style={{
                  fontSize: 28,
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'rgba(59,130,246,0.12)'
                }}>
                  📦
                </div>

                <Badge variant={
                  p.status === 'analyzed'
                    ? 'success'
                    : p.status === 'error'
                    ? 'error'
                    : 'info'
                }>
                  {p.status}
                </Badge>
              </div>

              <h3 style={{
                fontSize: 17,
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: 8
              }}>
                {p.name}
              </h3>

              <p style={{
                fontSize: 13,
                color: 'var(--text-muted)',
                marginBottom: 20,
                flex: 1,
                minHeight: 40,
                lineHeight: 1.6,
                overflow: 'hidden',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical'
              }}>
                {p.description || 'No description provided.'}
              </p>

              <div style={{
                borderTop: '1px solid var(--border-color)',
                paddingTop: 15,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8
              }}>
                <span style={{
                  fontSize: 11,
                  color: 'var(--text-muted)'
                }}>
                  📅 {new Date(p.created_at).toLocaleDateString()}
                </span>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/projects/${p.id}`);
                    }}
                  >
                    Open →
                  </button>

                  <button
                    className="btn btn-sm btn-danger"
                    title="Delete project"
                    onClick={(e) => handleDelete(p.id, e)}
                  >
                    🗑
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p style={{
        textAlign: 'center',
        fontSize: 12,
        color: 'var(--text-muted)',
        marginTop: 30
      }}>
        PredictiveBug • Project Management
      </p>

    </div>
  );
}
