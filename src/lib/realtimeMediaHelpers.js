/**
 * Browser helpers for calls/live: PiP (like IG/Facebook web pop-out) and lock-screen metadata.
 */

export async function requestPiPFromContainer(containerEl) {
  if (!containerEl || typeof document === 'undefined') return false;
  const video = containerEl.querySelector('video');
  if (!video || !document.pictureInPictureEnabled) return false;
  try {
    if (document.pictureInPictureElement === video) {
      await document.exitPictureInPicture();
      return true;
    }
    await video.requestPictureInPicture();
    return true;
  } catch {
    return false;
  }
}

export function setCallMediaSessionMetadata({ title, subtitle }) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title || 'Call',
      artist: subtitle || '',
      album: 'Kliq365',
    });
    navigator.mediaSession.playbackState = 'playing';
  } catch {
    /* noop */
  }
}

export function clearCallMediaSessionMetadata() {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = 'none';
  } catch {
    /* noop */
  }
}
