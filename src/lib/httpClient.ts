import axios from 'axios';
import { assertApiDestination } from './apiDestination';

// Normaliza as chaves usadas no restante do frontend.
// O backend espera um JWT válido em Authorization: Bearer <jwt>.
const AUTH_TOKEN_STORAGE_KEY = 'token';
const AUTH_TOKEN_LEGACY_KEYS = ['authToken', 'auth_token'];
const DEFAULT_API_BASE_URL = '/api/v1';

const normalizeApiBaseUrl = (value: string) => {
  const normalizedValue = value.trim().replace(/\/+$/, '');

  try {
    const url = new URL(normalizedValue);
    return url.toString().replace(/\/+$/, '');
  } catch {
    return normalizedValue;
  }
};

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL);

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

httpClient.interceptors.request.use((config) => {
  if (config.url) {
    config.url = config.url.replace(/^\/api(?=\/)/, '');
  }

  // Axios permits absolute URLs and request-level baseURL overrides. Validate
  // the actual resolved URL against the configured base before adding tokens.
  assertApiDestination(httpClient.getUri(config), API_BASE_URL);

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
