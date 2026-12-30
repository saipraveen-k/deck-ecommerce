import axios from 'axios';
import { useAuthStore } from '@/store/useAuthStore';

/**
 * Shared API client for the Express backend (apps/backend).
 * Auth uses the httpOnly `token` cookie the backend sets on login,
 * so every request is sent with credentials.
 */
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // The session has ended, so stop showing the customer as signed in
    if (error.response?.status === 401) useAuthStore.getState().logout();
    return Promise.reject(error);
  },
);

export default api;
