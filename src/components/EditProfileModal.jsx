import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Camera, Sparkles, MapPin, Globe } from 'lucide-react';
import { PROFILE_PHOTO_MAX_BYTES } from '@/constants/profileUpload';
import { ProfilePhotoUpload } from './ProfilePhotoUpload';
import { uploadFile } from '@/utils/upload';
import { blobDisplayUrl } from '@/utils/blobDisplayUrl';
import { apiClient } from '@/api/standaloneClient';

const modalTheme = (dark) => dark
  ? { bgCard: 'bg-[#14141f]/90', text: 'text-white', textMuted: 'text-gray-400', border: 'border-white/10', hover: 'hover:bg-white/5' }
  : { bgCard: 'bg-white/95', text: 'text-gray-900', textMuted: 'text-gray-400', border: 'border-gray-200', hover: 'hover:bg-gray-100' };

const inputClass = (dark) =>
  `w-full p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    dark ? 'bg-white/5 text-white placeholder-gray-400' : 'bg-gray-100 text-gray-900 placeholder-gray-500'
  }`;

/**
 * Enhanced Edit Profile modal with extensive fields and AI enhancements.
 * All changes apply globally on Save via updateUser (syncStore persists).
 */
export function EditProfileModal({ open, onClose, user, updateUser, theme: themeProp, darkMode = true }) {
  const theme = themeProp || modalTheme(darkMode);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [website, setWebsite] = useState('');
  const [avatar, setAvatar] = useState('');
  const [coverPhoto, setCoverPhoto] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAvatarLoading, setAiAvatarLoading] = useState(false);
  const [aiCoverLoading, setAiCoverLoading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const coverInputRef = useRef(null);

  useEffect(() => {
    if (open && user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setBio(user.bio || '');
      setLocation(user.location || '');
      setWebsite(user.website || '');
      setAvatar(user.avatar || '');
      setCoverPhoto(user.coverPhoto || '');
    }
  }, [open, user]);

  const handleAISuggestBio = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/suggest-bio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, username, currentBio: bio }),
      });
      const data = await res.json();
      if (data?.suggestion) setBio(data.suggestion);
    } catch {
      setBio(bio || '✨ Creating content that inspires');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAIEnhanceImage = async (target) => {
    const currentUrl = target === 'avatar'
      ? (avatar || user?.avatar)
      : (coverPhoto || user?.coverPhoto);
    if (!currentUrl) return;

    if (target === 'avatar') setAiAvatarLoading(true);
    if (target === 'cover') setAiCoverLoading(true);
    try {
      const res = await fetch('/api/ai/enhance-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: currentUrl, type: target }),
      });
      const data = await res.json();
      if (data?.url) {
        if (target === 'avatar') setAvatar(data.url);
        else setCoverPhoto(data.url);
      }
    } catch {
      // fall back silently to current image
    } finally {
      if (target === 'avatar') setAiAvatarLoading(false);
      if (target === 'cover') setAiCoverLoading(false);
    }
  };

  const handleCoverChange = async (e) => {
    const file = e.target?.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > PROFILE_PHOTO_MAX_BYTES) return;
    setCoverUploading(true);
    try {
      const url = await uploadFile(file);
      setCoverPhoto(url);
    } catch {
      // ignore
    } finally {
      setCoverUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedUsername = username.trim().replace(/^@/, '');
    if (!trimmedName || !trimmedUsername) return;

    const payload = {
      name: trimmedName,
      username: trimmedUsername,
      bio: bio.trim(),
      location: location.trim(),
      website: website.trim().replace(/^https?:\/\//, ''),
      avatar: avatar || user?.avatar,
      coverPhoto: coverPhoto || user?.coverPhoto,
    };
    updateUser(payload);
    if (import.meta.env?.VITE_API_URL && apiClient.auth.getToken()) {
      try {
        await apiClient.auth.updateMe(payload);
      } catch {
        // Local state already updated; backend persist is best-effort
      }
    }
    onClose();
  };

  if (!open) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 flex items-center justify-center z-[70] p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className={`${theme.bgCard} rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col border ${theme.border} overflow-hidden`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-4 border-b shrink-0" style={{ borderColor: 'inherit' }}>
            <h2 className={`text-xl font-bold ${theme.text}`}>Edit Profile</h2>
            <button onClick={onClose} className={`p-2 rounded-full ${theme.hover}`}>
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Cover photo */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${theme.text}`}>Cover photo</label>
              <div
                className="relative h-28 rounded-xl overflow-hidden border group cursor-pointer"
                style={{ borderColor: 'rgba(255,255,255,0.1)' }}
                onClick={() => coverInputRef.current?.click()}
              >
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverChange}
                  disabled={coverUploading}
                />
                {coverPhoto ? (
                  <img src={blobDisplayUrl(coverPhoto)} alt="Cover" className="w-full h-full object-cover" />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center ${darkMode ? 'bg-white/5' : 'bg-gray-100'}`}>
                    <Camera className={`w-10 h-10 ${theme.textMuted}`} />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  {coverUploading || aiCoverLoading ? (
                    <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <Camera className="w-8 h-8 text-white" />
                      <span className="text-[10px] font-medium text-white/90">Change / Enhance</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-2 flex justify-end">
                <motion.button
                  type="button"
                  onClick={() => handleAIEnhanceImage('cover')}
                  disabled={aiCoverLoading || !coverPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 border border-indigo-500/40 disabled:opacity-50"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiCoverLoading ? 'Enhancing…' : 'AI enhance cover'}
                </motion.button>
              </div>
            </div>

            {/* Profile photo */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${theme.text}`}>Profile photo</label>
              <div className="flex justify-center">
                <div className="p-[3px] rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500">
                  <ProfilePhotoUpload
                    avatar={user?.avatar}
                    value={avatar}
                    onChange={setAvatar}
                    size="lg"
                    showButton
                    className="[&_button]:rounded-full [&_div]:rounded-full"
                  />
                </div>
              </div>
              <div className="mt-3 flex justify-center">
                <motion.button
                  type="button"
                  onClick={() => handleAIEnhanceImage('avatar')}
                  disabled={aiAvatarLoading || !(avatar || user?.avatar)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 border border-indigo-500/40 disabled:opacity-50"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiAvatarLoading ? 'Enhancing…' : 'AI enhance avatar'}
                </motion.button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme.text}`}>Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Display name"
                  className={inputClass(darkMode)}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme.text}`}>Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username (no @)"
                  className={inputClass(darkMode)}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme.text}`}>Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about yourself..."
                  rows={3}
                  className={`${inputClass(darkMode)} resize-none`}
                />
                <motion.button
                  type="button"
                  onClick={handleAISuggestBio}
                  disabled={aiLoading}
                  className="mt-2 flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-400 border border-indigo-500/30 hover:from-indigo-500/30 hover:to-purple-500/30 transition-colors disabled:opacity-50"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Sparkles className="w-4 h-4" />
                  {aiLoading ? 'Generating...' : 'AI suggest bio'}
                </motion.button>
              </div>
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme.text} flex items-center gap-2`}>
                  <MapPin className="w-4 h-4" /> Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, Country"
                  className={inputClass(darkMode)}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-2 ${theme.text} flex items-center gap-2`}>
                  <Globe className="w-4 h-4" /> Website
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://..."
                  className={inputClass(darkMode)}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 p-4 border-t shrink-0" style={{ borderColor: 'inherit' }}>
            <motion.button
              onClick={onClose}
              className={`flex-1 py-2.5 rounded-xl border ${theme.border} ${theme.text} font-semibold`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              Cancel
            </motion.button>
            <motion.button
              onClick={handleSave}
              disabled={!name.trim() || !username.trim()}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              Save
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
