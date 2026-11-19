import axios from 'axios';

// Normaliza as chaves usadas no restante do frontend.
// O backend espera um JWT válido em Authorization: Bearer <jwt>.
const AUTH_TOKEN_STORAGE_KEY = 'token';
const AUTH_TOKEN_LEGACY_KEYS = ['authToken', 'auth_token'];
const DEFAULT_API_BASE_URL = 'http://localhost:3001/api/v1';

const normalizeApiBaseUrl = (value: string) => {
  const normalizedValue = value.trim().replace(/\/+$/, '');

  try {
    const url = new URL(normalizedValue);
    return url.toString().replace(/\/+$/, '');
  } catch {
    return normalizedValue;
  }
};

export const httpClient = axios.create({
  baseURL: normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL),
  timeout: 15000,
});

httpClient.interceptors.request.use((config) => {
  if (config.url) {
    config.url = config.url.replace(/^\/api(?=\/)/, '');
  }

  const token =
    localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) ||
    AUTH_TOKEN_LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean) ||
    null;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    if (String(config.baseURL || '').startsWith('/')) {
      config.headers['X-ERP-Authorization'] = `Bearer ${token}`;
    }
  }

  config.headers.Accept = 'application/json';
  return config;
});
