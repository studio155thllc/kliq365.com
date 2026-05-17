/**
 * Deterministic Agora room names for 1:1 calls (same pair → same channel).
 */
export function normalizeCallUsername(username) {
  return String(username || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 32);
}

export function buildCallChannelName(callerId, calleeUsername) {
  const a = String(callerId || 'u')
    .replace(/\W/g, '')
    .slice(0, 16);
  const b = normalizeCallUsername(calleeUsername) || 'guest';
  return `kliq-${a}-${b}`.slice(0, 64);
}
