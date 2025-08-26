export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

const DEFAULT_BASE_URL = (import.meta.env as { VITE_API_BASE_URL?: string })?.VITE_API_BASE_URL || 'http://localhost:8080';

export const apiBaseUrl: string = DEFAULT_BASE_URL.replace(/\/$/, '');

export async function apiRequest<T>(
  path: string,
  options: { method?: HttpMethod; headers?: Record<string, string>; body?: unknown; query?: Record<string, string | number | boolean | undefined> } = {}
): Promise<T> {
  const { method = 'GET', headers = {}, body, query } = options;

  const search = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) search.append(key, String(value));
    }
  }

  const url = `${apiBaseUrl}${path}${search.toString() ? `?${search.toString()}` : ''}`;
  
  // Debug logging
  console.log('=== API REQUEST DEBUG ===');
  console.log('Method:', method);
  console.log('Path:', path);
  console.log('Base URL:', apiBaseUrl);
  console.log('Full URL:', url);
  console.log('Headers:', headers);
  console.log('Body:', body);
  console.log('Query:', query);

  const resp = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  console.log('=== API RESPONSE DEBUG ===');
  console.log('Response status:', resp.status);
  console.log('Response headers:', Object.fromEntries(resp.headers.entries()));

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    console.error('API request failed:', resp.status, resp.statusText, text);
    throw new Error(`Request failed ${resp.status} ${resp.statusText}: ${text}`);
  }

  const contentType = resp.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const jsonResponse = await resp.json() as T;
    console.log('JSON response:', jsonResponse);
    return jsonResponse;
  }
  const textResponse = await resp.text() as T;
  console.log('Text response:', textResponse);
  return textResponse;
}
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api';
export const API_ORIGIN = (() => {
  try {
    const url = new URL(API_BASE);
    return `${url.protocol}//${url.host}`;
  } catch {
    return 'http://localhost:8080';
  }
})();

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText} ${text}`.trim());
  }
  return res.json() as Promise<T>;
}

export const api = {
  get: http,
};

export default api;





