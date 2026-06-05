import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request (if available)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 errors — clear token but DON'T redirect (let components handle it)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

// Predictions
export const predictAPI = {
  getSchema: () => api.get('/schema'),
  predict: (data) => api.post('/predict', data),
  getHistory: () => api.get('/predictions'),
  getDetail: (id) => api.get(`/predictions/${id}`),
};

// Reports
export const reportAPI = {
  generate: (predictionId) => api.post(`/reports/${predictionId}`),
  getStatus: (reportId) => api.get(`/reports/${reportId}/status`),
  download: (reportId) => api.get(`/reports/${reportId}/download`, { responseType: 'blob' }),
};

// Health
export const healthAPI = {
  check: () => api.get('/health'),
};

export default api;
