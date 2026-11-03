import React from 'react';
import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Top Navbar */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0,
        height: '64px',
        padding: '0 40px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'rgba(15, 17, 23, 0.85)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border-color)',
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 36,
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            borderRadius: 8,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20
          }}>
            🔮
          </div>
          <span style={{
            fontWeight: 800, fontSize: 18,
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
          }}>
            PredictiveBug
          </span>
        </div>
        <div style={{ display: 'flex', gap: 14 }}>
          <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Get Started Free</Link>
        </div>
      </nav>

      {/* Hero Section */}
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '120px 24px 60px',
        background: 'radial-gradient(circle at 50% 20%, rgba(99, 102, 241, 0.18) 0%, transparent 60%)'
      }}>
        <div className="badge badge-info" style={{ marginBottom: 20, padding: '6px 16px', fontSize: 12 }}>
          🚀 Intelligent Bug Prediction & Risk-Based Testing System
        </div>
        <h1 style={{
          fontSize: 'clamp(36px, 5.5vw, 68px)',
          fontWeight: 800,
          lineHeight: 1.15,
          marginBottom: 24,
          maxWidth: 900,
          background: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          Predict Defect-Prone Modules Before Deployment
        </h1>
        <p style={{
          fontSize: 18,
          color: 'var(--text-secondary)',
          maxWidth: 680,
          marginBottom: 36,
          lineHeight: 1.6
        }}>
          PredictiveBug mines GitHub commit history, extracts code complexity and churn metrics, 
          trains machine learning models, and computes change impact propagation to recommend test priorities.
        </p>

        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" className="btn btn-primary btn-lg">
            ⚡ Start Predicting Bugs
          </Link>
          <Link to="/login" className="btn btn-secondary btn-lg">
            Sign In to Dashboard →
          </Link>
        </div>

        {/* Feature Grid */}
        <div className="grid-3" style={{ maxWidth: 1100, width: '100%', marginTop: 80, textAlign: 'left' }}>
          <div className="card">
            <div style={{ fontSize: 32, marginBottom: 12 }}>🔗</div>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>GitHub Repository Sync</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Seamlessly connect public or private repositories. Collect commits, files modified, and code churn without duplicates.
            </p>
          </div>
          <div className="card">
            <div style={{ fontSize: 32, marginBottom: 12 }}>📏</div>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Software Code Metrics</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Calculates LOC, Cyclomatic Complexity via Radon, commit frequency, code churn, and modification density per module.
            </p>
          </div>
          <div className="card">
            <div style={{ fontSize: 32, marginBottom: 12 }}>🤖</div>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Multi-Model Machine Learning</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Evaluates Random Forest, Gradient Boosting, Logistic Regression, and Decision Trees to select the optimal model.
            </p>
          </div>
          <div className="card">
            <div style={{ fontSize: 32, marginBottom: 12 }}>🎯</div>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Risk Classification</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Accurately categorizes modules into Low (0-39), Medium (40-69), and High (70-100) risk with explainable factors.
            </p>
          </div>
          <div className="card">
            <div style={{ fontSize: 32, marginBottom: 12 }}>🌐</div>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Impact Propagation Graph</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Identifies direct and cascading indirect module dependencies affected by recent commits or change proposals.
            </p>
          </div>
          <div className="card">
            <div style={{ fontSize: 32, marginBottom: 12 }}>✅</div>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Intelligent Testing Priorities</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Generates prioritized test execution plans, regression testing targets, and tracks live testing results.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
