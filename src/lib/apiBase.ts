const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
const NORMALIZED_API_BASE = RAW_API_BASE.trim().replace(/\/+$/, '');

/**
 * Resolves a backend API path.
 * - On full-stack hosting (Cloud Run / Node server): stays relative (`/api/...`).
 * - On static GitHub Pages: uses `VITE_API_BASE_URL` if configured in GitHub repository Variables.
 */
export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return NORMALIZED_API_BASE ? `${NORMALIZED_API_BASE}${cleanPath}` : cleanPath;
}
