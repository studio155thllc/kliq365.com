import { getAuthToken } from '@/lib/authToken';

const MAX_SIZE_MB = 5;

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Upload a profile photo via the base64 JSON endpoint (`POST /api/uploads/avatar`).
 * Validates type/size client-side, sends the app's auth token, and returns the
 * hosted URL. Throws with a clear message on failure.
 */
export async function uploadAvatar(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select an image file');
  }
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    throw new Error(`Image must be under ${MAX_SIZE_MB}MB`);
  }

  const base64 = await fileToBase64(file);
  const token = getAuthToken();

  const res = await fetch('/api/uploads/avatar', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ base64, filename: file.name }),
  });

  const body: { url?: string; error?: string } = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || 'Avatar upload failed');
  }
  if (!body.url) {
    throw new Error('No URL in upload response');
  }
  return body.url;
}
