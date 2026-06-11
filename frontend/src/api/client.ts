import axios, { type AxiosError, type AxiosRequestConfig, type AxiosInstance } from 'axios';
import type { ApiError } from './types';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

interface AuthBridge {
  getAccessToken: () => string | null;
  setAccessToken: (token: string | null) => void;
  onUnauthorized: () => void;
}

// The auth store wires itself in here at app bootstrap to break the circular
// dependency (store imports api, api needs store for tokens).
let bridge: AuthBridge | null = null;
export function bindAuth(b: AuthBridge): void { bridge = b; }

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,        // send refresh cookie on /auth/refresh
  timeout: 30_000,
});

api.interceptors.request.use((config) => {
  const token = bridge?.getAccessToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

// ----- silent refresh ----------------------------------------------------
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<{ accessToken: string }>(`${BASE_URL}/auth/refresh`, {}, { withCredentials: true })
      .then((r) => {
        const newToken = r.data.accessToken;
        bridge?.setAccessToken(newToken);
        return newToken;
      })
      .catch(() => {
        bridge?.setAccessToken(null);
        return null;
      })
      .finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (r) => r,
  async (err: AxiosError<ApiError>) => {
    const original = err.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = err.response?.status;

    if (status === 401 && original && !original._retry && !original.url?.includes('/auth/')) {
      original._retry = true;
      const token = await refreshAccessToken();
      if (token) {
        original.headers = { ...(original.headers ?? {}), Authorization: `Bearer ${token}` };
        return api.request(original);
      }
      bridge?.onUnauthorized();
    }

    return Promise.reject(err);
  },
);

export function getErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  const ax = err as AxiosError<ApiError>;
  return ax?.response?.data?.error?.message || ax?.message || fallback;
}
