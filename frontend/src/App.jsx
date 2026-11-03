import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProjectProvider } from './context/ProjectContext';

// Layout
import AppLayout from './components/layout/AppLayout';

// Auth pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// App pages
import DashboardPage from './pages/DashboardPage';
import ProjectsPage from './pages/projects/ProjectsPage';
import CreateProjectPage from './pages/projects/CreateProjectPage';
import ProjectDetailPage from './pages/projects/ProjectDetailPage';
import GitHubIntegrationPage from './pages/github/GitHubIntegrationPage';
import CommitHistoryPage from './pages/github/CommitHistoryPage';
import CodeMetricsPage from './pages/metrics/CodeMetricsPage';
import BugAnalysisPage from './pages/bugs/BugAnalysisPage';
import FeatureAnalysisPage from './pages/ml/FeatureAnalysisPage';
import MLTrainingPage from './pages/ml/MLTrainingPage';
import BugPredictionPage from './pages/ml/BugPredictionPage';
import RiskAnalysisPage from './pages/ml/RiskAnalysisPage';
import ImpactPropagationPage from './pages/impact/ImpactPropagationPage';
import TestingPage from './pages/testing/TestingPage';
import ReportsPage from './pages/reports/ReportsPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div className="spinner" style={{ width: 40, height: 40 }}></div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProjectProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#1e2235',
                color: '#e8eaed',
                border: '1px solid #2d3150',
                borderRadius: '8px',
              },
            }}
          />
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
            
            {/* Protected routes */}
            <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="projects/create" element={<CreateProjectPage />} />
              <Route path="projects/:id" element={<ProjectDetailPage />} />
              <Route path="projects/:id/github" element={<GitHubIntegrationPage />} />
              <Route path="projects/:id/commits" element={<CommitHistoryPage />} />
              <Route path="projects/:id/metrics" element={<CodeMetricsPage />} />
              <Route path="projects/:id/bugs" element={<BugAnalysisPage />} />
              <Route path="projects/:id/features" element={<FeatureAnalysisPage />} />
              <Route path="projects/:id/training" element={<MLTrainingPage />} />
              <Route path="projects/:id/predictions" element={<BugPredictionPage />} />
              <Route path="projects/:id/risk" element={<RiskAnalysisPage />} />
              <Route path="projects/:id/impact" element={<ImpactPropagationPage />} />
              <Route path="projects/:id/testing" element={<TestingPage />} />
              <Route path="projects/:id/reports" element={<ReportsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ProjectProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
