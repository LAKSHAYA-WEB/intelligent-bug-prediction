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
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">📁 Project Management</h1>
          <p className="page-subtitle">Configure software repositories, commit analysis, and prediction pipelines</p>
        </div>
        <Link to="/projects/create" className="btn btn-primary">
          + New Project
        </Link>
      </div>

      {/* Search and Filters */}
      <div style={{ marginBottom: 20 }}>
        <input
          type="text"
          className="form-input"
          placeholder="🔍 Search projects by name or description..."
          style={{ maxWidth: 400 }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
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
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          No projects found matching "{searchTerm}".
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="card"
              style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
              onClick={() => navigate(`/projects/${p.id}`)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ fontSize: 32 }}>📦</div>
                <Badge variant={p.status === 'analyzed' ? 'success' : p.status === 'error' ? 'error' : 'info'}>
                  {p.status}
                </Badge>
              </div>

              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
                {p.name}
              </h3>
              <p style={{
                fontSize: 13,
                color: 'var(--text-muted)',
                marginBottom: 16,
                flex: 1,
                minHeight: 38,
                overflow: 'hidden',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical'
              }}>
                {p.description || 'No description provided.'}
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {new Date(p.created_at).toLocaleDateString()}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/projects/${p.id}`);
                    }}
                  >
                    Open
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
    </div>
  );
}
