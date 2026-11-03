import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectsAPI } from '../../services/api';
import toast from 'react-hot-toast';

export default function CreateProjectPage() {
  const [form, setForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Project name is required.');
      return;
    }

    setLoading(true);
    try {
      const res = await projectsAPI.create({
        name: form.name.trim(),
        description: form.description.trim() || null,
      });
      toast.success('Project created successfully!');
      // Navigate to repository connection page for this project
      navigate(`/projects/${res.data.id}/github`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create project.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Create New Project</h1>
        <p className="page-subtitle">Initialize a bug prediction workspace and prepare for GitHub synchronization</p>
      </div>

      <div style={{ maxWidth: 600 }}>
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Project Name *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Payment Gateway Service, Auth Module"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description (Optional)</label>
              <textarea
                className="form-textarea"
                placeholder="Brief summary of the software project, release targets, or component context..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><span className="spinner" style={{ width: 16, height: 16 }}></span> Creating Project...</> : '✓ Create & Connect GitHub'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/projects')}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
