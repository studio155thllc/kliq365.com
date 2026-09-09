/**
 * Profile photo upload. Users can upload their own avatar.
 * Uses uploadFile (Vercel Blob or backend) and updates syncStore.
 * Persists avatar to backend for all accounts when API is configured.
 */
import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';
import { PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_MAX_MB } from '@/constants/profileUpload';
import { uploadAvatar } from '@/lib/uploadAvatar';
import { blobDisplayUrl } from '@/utils/blobDisplayUrl';
import { apiClient } from '@/api/standaloneClient';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

export function ProfilePhotoUpload({ avatar, size = 'md', showButton = true, className = '', value, onChange }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const updateUser = useSyncStore((s) => s.updateUser);
  const isControlled = typeof onChange === 'function';
  const displayAvatar = value ?? avatar;

  const sizes = {
    sm: 'w-12 h-12',
    md: 'w-24 h-24',
    lg: 'w-32 h-32',
    xl: 'w-40 h-40',
  };

  const handleFile = async (e) => {
    const file = e.target?.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      setError('Please select an image (JPEG, PNG, WebP, or GIF)');
      return;
    }
    if (file.size > PROFILE_PHOTO_MAX_BYTES) {
      setError(`Image must be under ${PROFILE_PHOTO_MAX_MB} MB`);
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const url = await uploadAvatar(file);
      if (isControlled) {
        onChange(url);
      } else {
        updateUser({ avatar: url });
        // Persist avatar to backend for all accounts when API is configured
        if (import.meta.env?.VITE_API_URL && apiClient.auth.getToken()) {
          try {
            await apiClient.auth.updateMe({ avatar: url });
          } catch {
            // Local state already updated; backend persist is best-effort
          }
        }
      }
    } catch (err) {
      setError(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className={`relative group ${className}`}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={handleFile}
        disabled={uploading}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="relative block rounded-full overflow-hidden focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-[var(--background)]"
        aria-label="Change profile photo"
      >
        <div className={`${sizes[size]} rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center overflow-hidden`}>
          {displayAvatar ? (
            <img src={blobDisplayUrl(displayAvatar)} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <Camera className="w-1/2 h-1/2 text-gray-400" />
          )}
        </div>
        {showButton && (
          <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Camera className="w-8 h-8 text-white" />
            <span className="sr-only">Change photo</span>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </button>
      {error && (
        <p className="mt-1 text-xs text-red-500 text-center">{error}</p>
      )}
    </div>
  );
}
