import axios from 'axios';
import { ACTIVE_TOKEN_KEY } from '../utils/heroStorage';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(ACTIVE_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem(ACTIVE_TOKEN_KEY);
      window.dispatchEvent(new Event('kid:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;