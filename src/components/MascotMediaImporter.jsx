import React, { useRef, useState } from 'react';
import { FileAudio, Film, Loader2, Check, Trash2 } from 'lucide-react';
import { uploadFile } from '@/utils/upload';
import {
  getMascotVideoUrl,
  resolveMascotAudioUrl,
  setMascotMediaOverride,
  resetMascotAudioCache,
} from '@/constants/mascotMedia';

const AUDIO_ACCEPT = 'audio/*,video/mp4,audio/mp4,.mp3,.m4a,.wav,.ogg,.aac,.mp4';
const VIDEO_ACCEPT = 'video/mp4,.mp4';
const MAX_BYTES = 25 * 1024 * 1024;

/**
 * Pick mascot video / voiceover from the user's files.
 * Uploads to Blob when possible; falls back to a data URL for offline/local.
 */
export default function MascotMediaImporter({ dark = true }) {
  const audioInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const [busy, setBusy] = useState(null); // 'audio' | 'video' | null
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [audioUrl, setAudioUrl] = useState(() => {
    try {
      return localStorage.getItem('kliq365-mascot-audio-url') || '';
    } catch {
      return '';
    }
  });
  const [videoUrl, setVideoUrl] = useState(() => getMascotVideoUrl());

  const text = dark ? 'text-white' : 'text-gray-900';
  const muted = dark ? 'text-white/60' : 'text-gray-500';
  const card = dark
    ? 'bg-white/5 border-white/10'
    : 'bg-gray-50 border-gray-200';

  const persistFile = async (file, kind) => {
    setError('');
    setMessage('');
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError(`File must be under ${MAX_BYTES / (1024 * 1024)} MB`);
      return;
    }
    setBusy(kind);
    try {
      let url;
      try {
        url = await uploadFile(file);
      } catch {
        // Offline / upload unavailable — keep a data URL (audio clips stay small enough).
        url = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error('Could not read file'));
          r.readAsDataURL(file);
        });
        if (url.length > 4_500_000) {
          throw new Error('File too large to store offline — sign in and retry so it can upload to the CDN');
        }
      }
      setMascotMediaOverride(kind, url);
      if (kind === 'audio') {
        resetMascotAudioCache();
        setAudioUrl(url);
        await resolveMascotAudioUrl();
        setMessage(`Audio saved from “${file.name}”. Refresh Showcase or sign in to hear it.`);
      } else {
        setVideoUrl(url);
        setMessage(`Video saved from “${file.name}”. Hard-refresh to see it on Showcase.`);
      }
    } catch (e) {
      setError(e?.message || 'Import failed');
    } finally {
      setBusy(null);
    }
  };

  const clear = (kind) => {
    setMascotMediaOverride(kind, null);
    if (kind === 'audio') {
      resetMascotAudioCache();
      setAudioUrl('');
    } else {
      setVideoUrl(getMascotVideoUrl());
    }
    setMessage(kind === 'audio' ? 'Custom audio cleared.' : 'Custom video cleared (using default).');
    setError('');
  };

  return (
    <div className={`rounded-2xl border p-5 ${card}`}>
      <h3 className={`text-lg font-bold mb-1 ${text}`}>Mascot media</h3>
      <p className={`text-sm mb-4 ${muted}`}>
        Add voiceover or a new dragon clip from your files. Accepts MP3, M4A, WAV, OGG, AAC, or MP4.
      </p>

      <div className="flex flex-col sm:flex-row gap-3 mb-3">
        <input
          ref={audioInputRef}
          type="file"
          accept={AUDIO_ACCEPT}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            persistFile(f, 'audio');
          }}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept={VIDEO_ACCEPT}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            persistFile(f, 'video');
          }}
        />
        <button
          type="button"
          disabled={!!busy}
          onClick={() => audioInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold text-white disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
        >
          {busy === 'audio' ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileAudio className="w-5 h-5" />}
          Choose audio / MP4 voice
        </button>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => videoInputRef.current?.click()}
          className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold border disabled:opacity-50 ${
            dark ? 'border-white/20 hover:bg-white/5' : 'border-gray-300 hover:bg-gray-100'
          } ${text}`}
        >
          {busy === 'video' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Film className="w-5 h-5" />}
          Choose video MP4
        </button>
      </div>

      <div className={`text-xs space-y-1 ${muted}`}>
        <p>
          Audio: {audioUrl ? <span className="text-emerald-400 inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" /> custom</span> : 'using /mascot/dragon-hero-audio.* if present'}
          {audioUrl ? (
            <button type="button" onClick={() => clear('audio')} className="ml-2 inline-flex items-center gap-1 underline">
              <Trash2 className="w-3 h-3" /> clear
            </button>
          ) : null}
        </p>
        <p className="truncate" title={videoUrl}>
          Video: {videoUrl.startsWith('http') || videoUrl.startsWith('data:') ? (
            <span className="text-emerald-400 inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" /> custom</span>
          ) : (
            videoUrl
          )}
          {(videoUrl.startsWith('http') || videoUrl.startsWith('data:')) ? (
            <button type="button" onClick={() => clear('video')} className="ml-2 inline-flex items-center gap-1 underline">
              <Trash2 className="w-3 h-3" /> clear
            </button>
          ) : null}
        </p>
      </div>

      {message ? <p className="mt-3 text-sm text-emerald-400">{message}</p> : null}
      {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}
    </div>
  );
}
