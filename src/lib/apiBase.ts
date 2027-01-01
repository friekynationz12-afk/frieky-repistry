const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
const NORMALIZED_API_BASE = RAW_API_BASE.trim().replace(/\/+$/, '');

/**
 * Resolves a backend API path.
 * - On full-stack hosting (Cloud Run / Node server): stays relative (`/api/...`).
 * - On static GitHub Pages: uses `VITE_API_BASE_URL` if configured in GitHub repository Variables.
 */
export function getApiBaseUrl(): string {
  return NORMALIZED_API_BASE;
}

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return NORMALIZED_API_BASE ? `${NORMALIZED_API_BASE}${cleanPath}` : cleanPath;
}

/**
 * True when running on static GitHub Pages hosting with no external backend API URL configured.
 * Avoids firing 404/405 requests to `/api/*` endpoints that do not exist on static hosting.
 */
export function isStaticFrontendOnly(): boolean {
  if (NORMALIZED_API_BASE) return false;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'kisakyemarket.online' ||
    host === 'www.kisakyemarket.online' ||
    host.endsWith('.github.io')
  );
}
