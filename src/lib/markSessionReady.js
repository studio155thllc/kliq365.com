/** Notify RemoteDataBridge that auth / has-entered state changed in this tab. */
export function markSessionReady() {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new Event('kliq365-session-ready'));
  } catch {
    /* ignore */
  }
}
