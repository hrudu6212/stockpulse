// Cache-busting fetch wrapper — ensures every request hits the server fresh
const REFRESH_MS = 5000;

export function liveFetch(url: string, options?: RequestInit): Promise<Response> {
  const separator = url.includes('?') ? '&' : '?';
  const cacheBust = `${separator}_t=${Date.now()}`;
  return fetch(url + cacheBust, {
    ...options,
    cache: 'no-store',
    headers: {
      ...(options?.headers || {}),
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
    },
  });
}

export function useRefreshInterval() {
  return REFRESH_MS;
}

export { REFRESH_MS };
