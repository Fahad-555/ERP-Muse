import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
export async function withDemoFallback<T>(apiFn:()=>Promise<T>,demoFn:()=>T):Promise<T>{if(DEMO_MODE)return demoFn();try{return await apiFn()}catch(e){if(axios.isAxiosError(e)&&!e.response)return demoFn();throw e}}

// The NestJS API speaks camelCase; the StitchERP frontend speaks snake_case
// (Oracle-style names, matching the APEX app). Convert at the boundary so
// every page and service keeps working with the names it was written for.
function toSnakeKey(key: string): string {
  return key.replace(/([A-Z])/g, '_$1').toLowerCase();
}

function toCamelKey(key: string): string {
  return key.replace(/_([a-z])/g, (_m: string, c: string) => c.toUpperCase());
}

function convertKeys(value: unknown, convert: (k: string) => string): unknown {
  if (Array.isArray(value)) return value.map((v) => convertKeys(v, convert));
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        convert(k),
        convertKeys(v, convert),
      ]),
    );
  }
  return value;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('stitcherp_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data && typeof config.data === 'object') {
    config.data = convertKeys(config.data, toCamelKey);
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.data && typeof response.data === 'object') {
      response.data = convertKeys(response.data, toSnakeKey);
    }
    return response;
  },
  (error) => {
    if (error?.response?.status === 401 && localStorage.getItem('stitcherp_token') !== 'demo-token') {
      localStorage.removeItem('stitcherp_token');
      localStorage.removeItem('stitcherp_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export function apiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return `Backend not connected — the StitchERP API at ${API_BASE_URL} is not reachable.`;
    }
    const data = error.response.data as { message?: string | string[] } | undefined;
    if (data?.message) {
      return Array.isArray(data.message) ? data.message.join(', ') : data.message;
    }
    return `Request failed (${error.response.status}).`;
  }
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}

export default api;
