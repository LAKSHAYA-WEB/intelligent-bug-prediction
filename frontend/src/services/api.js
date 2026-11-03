import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 60000,
});

// Request interceptor - add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('predictivebug_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('predictivebug_token');
      localStorage.removeItem('predictivebug_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// Projects
export const projectsAPI = {
  create: (data) => api.post('/projects', data),
  getAll: () => api.get('/projects'),
  getById: (id) => api.get(`/projects/${id}`),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
};

// GitHub
export const githubAPI = {
  validate: (data) => api.post('/github/validate', data),
  connect: (projectId, data) => api.post(`/github/${projectId}/connect`, data),
  getCommits: (projectId, params) => api.get(`/github/${projectId}/commits`, { params }),
  sync: (projectId, data) => api.post(`/github/${projectId}/sync`, data),
};

// Metrics
export const metricsAPI = {
  getMetrics: (projectId) => api.get(`/metrics/${projectId}`),
  getModules: (projectId) => api.get(`/modules/${projectId}`),
};

// Bugs
export const bugsAPI = {
  upload: (projectId, formData) => api.post(`/bugs/upload/${projectId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getBugs: (projectId) => api.get(`/bugs/${projectId}`),
  collectFromGitHub: (projectId) => api.post(`/bugs/collect/${projectId}`),
};

// ML
export const mlAPI = {
  train: (projectId, data) => api.post(`/ml/train/${projectId}`, data),
  predict: (projectId) => api.post(`/predictions/${projectId}`),
  getPredictions: (projectId) => api.get(`/predictions/${projectId}`),
  getModelPerformance: (projectId) => api.get(`/predictions/${projectId}/model-performance`),
};

// Impact
export const impactAPI = {
  analyze: (projectId, data) => api.post(`/impact/analyze/${projectId}`, data),
  getImpact: (projectId) => api.get(`/impact/${projectId}`),
};

// Testing
export const testingAPI = {
  getRecommendations: (projectId) => api.get(`/testing/recommendations/${projectId}`),
  generate: (projectId) => api.post(`/testing/generate/${projectId}`),
  updateStatus: (id, data) => api.put(`/testing/recommendations/${id}/status`, data),
  addResult: (data) => api.post('/testing/results', data),
};

// Dashboard
export const dashboardAPI = {
  getDashboard: (projectId) => api.get(`/dashboard/${projectId}`),
  getOverview: () => api.get('/dashboard/overview'),
};

// Reports
export const reportsAPI = {
  getReport: (projectId) => api.get(`/reports/${projectId}`),
  downloadPdf: (projectId) => api.get(`/reports/${projectId}/pdf`, { responseType: 'blob' }),
  downloadCsv: (projectId) => api.get(`/reports/${projectId}/csv`, { responseType: 'blob' }),
};
