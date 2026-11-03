import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { impactAPI, metricsAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import Badge from '../../components/common/Badge';
import toast from 'react-hot-toast';

export default function ImpactPropagationPage() {
  const { id } = useParams();
  const [modules, setModules] = useState([]);
  const [selectedModule, setSelectedModule] = useState('');
  const [impactData, setImpactData] = useState(null);
  const [graphData, setGraphData] = useState({ nodes: [], edges: [] });
  const [analyzing, setAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInitial = async () => {
    setLoading(true);
    try {
      const [mRes, gRes] = await Promise.all([
        metricsAPI.getModules(id),
        fetch(`/api/impact/dependencies/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('predictivebug_token')}` },
        }).then((r) => r.json()),
      ]);
      setModules(mRes.data);
      setGraphData(gRes);
      if (mRes.data.length > 0) {
        setSelectedModule(mRes.data[0].module_path);
        // Run initial impact analysis
        runAnalysis(mRes.data[0].module_path);
      }
    } catch (err) {
      setError('Failed to load dependency and module graph data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, [id]);

  const runAnalysis = async (modPath) => {
    setAnalyzing(true);
    try {
      const res = await impactAPI.analyze(id, { changed_module: modPath });
      setImpactData(res.data);
    } catch (err) {
      toast.error('Impact analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSimulate = (e) => {
    e.preventDefault();
    if (selectedModule) {
      runAnalysis(selectedModule);
    }
  };

  if (loading) return <LoadingSpinner message="Building dependency graph and calculating ripple effects..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadInitial} />;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">🌐 Module Dependency & Change Impact Propagation</h1>
          <p className="page-subtitle">Simulate code modifications and compute cascading ripple effects on dependent components</p>
        </div>
        <Link to={`/projects/${id}/testing`} className="btn btn-primary">
          Testing Plan →
        </Link>
      </div>

      {/* Simulator Control */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Change Impact Simulator</div>
            <div className="card-subtitle">Choose a module to evaluate which components require regression verification if altered</div>
          </div>
        </div>

        <form onSubmit={handleSimulate} style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 300 }}>
            <label className="form-label">Simulate Change In Module</label>
            <select
              className="form-select"
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
            >
              {modules.map((m) => (
                <option key={m.id} value={m.module_path}>
                  {m.module_path} ({m.language || 'Other'})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ marginTop: 24 }}
            disabled={analyzing}
          >
            {analyzing ? (
              <>
                <span className="spinner" style={{ width: 16, height: 16 }}></span>
                Calculating Propagation...
              </>
            ) : (
              '⚡ Simulate Impact'
            )}
          </button>
        </form>
      </div>

      {/* Impact Result KPI Cards */}
      {impactData && (
        <div className="grid-3" style={{ marginBottom: 24 }}>
          <div className="card" style={{ background: 'var(--bg-secondary)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Change Impact Score</div>
            <div style={{
              fontSize: 28,
              fontWeight: 800,
              color: impactData.impact_score > 50 ? 'var(--accent-red)' : impactData.impact_score > 20 ? 'var(--accent-yellow)' : 'var(--accent-green)',
              marginTop: 4
            }}>
              {impactData.impact_score}%
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              Proportion of total codebase potentially affected
            </div>
          </div>

          <div className="card" style={{ background: 'var(--bg-secondary)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Directly Dependent</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-blue)', marginTop: 4 }}>
              {impactData.directly_affected?.length || 0}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              Direct callers, imports, or co-modified siblings (Distance = 1)
            </div>
          </div>

          <div className="card" style={{ background: 'var(--bg-secondary)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Cascading Indirect</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-purple)', marginTop: 4 }}>
              {impactData.indirectly_affected?.length || 0}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              Secondary ripple dependencies (Distance &gt;= 2)
            </div>
          </div>
        </div>
      )}

      {/* Detailed Affected Lists */}
      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Directly Affected Modules (Immediate Risk)</div>
              <div className="card-subtitle">Require immediate unit & integration re-testing</div>
            </div>
            <Badge variant="high">{impactData?.directly_affected?.length || 0}</Badge>
          </div>

          {impactData?.directly_affected?.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {impactData.directly_affected.map((mod, i) => (
                <li
                  key={i}
                  style={{
                    padding: '8px 12px',
                    marginBottom: 6,
                    background: 'var(--bg-secondary)',
                    borderRadius: 6,
                    fontFamily: 'monospace',
                    fontSize: 12,
                    color: 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span style={{ color: 'var(--accent-red)' }}>▶</span> {mod}
                </li>
              ))}
            </ul>
          ) : (
            <div style={{ padding: '30px 10px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No direct dependencies detected for this module.
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Indirectly Affected Modules (Regression Risk)</div>
              <div className="card-subtitle">Require scheduled regression test verification</div>
            </div>
            <Badge variant="warning">{impactData?.indirectly_affected?.length || 0}</Badge>
          </div>

          {impactData?.indirectly_affected?.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {impactData.indirectly_affected.map((mod, i) => (
                <li
                  key={i}
                  style={{
                    padding: '8px 12px',
                    marginBottom: 6,
                    background: 'var(--bg-secondary)',
                    borderRadius: 6,
                    fontFamily: 'monospace',
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span style={{ color: 'var(--accent-yellow)' }}>▷</span> {mod}
                </li>
              ))}
            </ul>
          ) : (
            <div style={{ padding: '30px 10px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No indirect ripple effects detected for this component.
            </div>
          )}
        </div>
      </div>

      {/* Visual Dependency Graph representation */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Dependency & Co-Change Relationship Map</div>
            <div className="card-subtitle">Graph topology linking project components</div>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {graphData.nodes?.length || 0} Nodes • {graphData.edges?.length || 0} Relationships
          </span>
        </div>

        {graphData.nodes?.length > 0 ? (
          <div style={{
            background: 'var(--bg-secondary)',
            borderRadius: 8,
            padding: 24,
            maxHeight: 400,
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {graphData.nodes.map((n, i) => {
                const isSelected = n.id === selectedModule;
                const isDirect = impactData?.directly_affected?.includes(n.id);
                const isIndirect = impactData?.indirectly_affected?.includes(n.id);
                return (
                  <div
                    key={i}
                    onClick={() => {
                      setSelectedModule(n.id);
                      runAnalysis(n.id);
                    }}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontFamily: 'monospace',
                      cursor: 'pointer',
                      border: isSelected
                        ? '2px solid var(--accent-blue)'
                        : isDirect
                        ? '2px solid var(--accent-red)'
                        : isIndirect
                        ? '2px solid var(--accent-yellow)'
                        : '1px solid var(--border-color)',
                      background: isSelected
                        ? 'var(--accent-blue-light)'
                        : isDirect
                        ? 'var(--accent-red-light)'
                        : 'var(--bg-card)',
                      color: 'var(--text-primary)',
                      transition: 'all 0.2s',
                    }}
                  >
                    <b>{n.name}</b>
                    <span style={{ marginLeft: 6, opacity: 0.6 }}>({n.language})</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
            No dependency links identified yet. Synchronize repository commits.
          </div>
        )}
      </div>
    </div>
  );
}
