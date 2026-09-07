/**
 * Resolve `/api/...` suffix for Express proxy.
 * Vercel catch-all `[...path]` is unreliable for non-Next apps — always fall back to URL parse.
 */
export function resolveProxyPath(req, queryKey = 'path') {
  const raw = req.query?.[queryKey];
  if (Array.isArray(raw) && raw.length) {
    return raw.filter(Boolean).join('/');
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim().replace(/^\/+/, '');
  }

  const url = String(req.url || '');
  const pathOnly = url.split('?')[0] || '';
  // /api/k365-proxy → ignore; /api/health → health; /api/compliance/summary → compliance/summary
  const m = pathOnly.match(/^\/api\/(.+)$/);
  if (!m) return '';
  let p = m[1].replace(/^\/+/, '');
  if (!p || p === 'k365-proxy' || p === '[...path]' || p === 'proxy') return '';
  // Strip dedicated wrapper filenames if somehow present
  if (p.startsWith('k365-proxy')) return '';
  return p;
}
