import axios from 'axios';
import { config } from '../utils/config';
import { useAuthStore } from '../store/useAuthStore';

export const api = axios.create({ baseURL: `${config.apiUrl}/api/v1`, timeout: 15000 });

api.interceptors.request.use((request) => {
  // Each browser tab has its own in-memory role session. Do not read the shared
  // `rapido-session` localStorage key here: another role's tab can overwrite it.
  const token = useAuthStore.getState().token;
  if (token) request.headers.Authorization = `Bearer ${token}`;
  else delete request.headers.Authorization;
  return request;
});

// Unwraps { success, data } and normalises errors to { status, code, message, details }.
api.interceptors.response.use(
  (res) => res.data.data,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') window.dispatchEvent(new Event('rapido:session-expired'));
    const apiError = err.response?.data?.error;
    return Promise.reject({
      status: err.response?.status ?? 0,
      code: apiError?.code ?? (err.response ? 'SERVER_ERROR' : 'NETWORK_ERROR'),
      message: apiError?.message ?? (err.response ? 'Something went wrong' : 'Cannot reach the server'),
      details: apiError?.details,
    });
  },
);

export const getHealth = () => api.get('/health');
