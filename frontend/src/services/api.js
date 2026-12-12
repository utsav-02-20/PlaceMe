import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const url = err.config?.url || '';
    if (status === 401 && !url.includes('/auth/')) {
      localStorage.removeItem('token');
      localStorage.removeItem('fullName');
      localStorage.removeItem('role');
    }
    return Promise.reject(err);
  }
);

export default api;

export const auth = {
  login: (body) => api.post('/auth/login', body).then(r => r.data),
  signup: (body) => api.post('/auth/signup', body).then(r => r.data),
};

export const jobs = {
  list: () => api.get('/jobs').then(r => r.data),
  get: (id) => api.get(`/jobs/${id}`).then(r => r.data),
  create: (body) => api.post('/jobs', body).then(r => r.data),
};

export const applications = {
  apply: (jobId) => api.post('/applications', { jobId }).then(r => r.data),
  mine: () => api.get('/applications/mine').then(r => r.data),
  forJob: (jobId) => api.get(`/applications/job/${jobId}`).then(r => r.data),
};

export const ai = {
  jobs: () => api.get('/ai/jobs').then(r => r.data),
  companies: () => api.get('/ai/companies').then(r => r.data),
  analyze: (formData) => api.post('/ai/analyze', formData).then(r => r.data),
  readiness: (formData) => api.post('/ai/readiness', formData).then(r => r.data),
  compareBatch: (formData) => api.post('/ai/compare-batch', formData).then(r => r.data),
};
