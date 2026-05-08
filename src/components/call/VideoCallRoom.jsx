/**
 * Video Call Room – 1:1 or small group video calls (Agora RTC).
 * Premium UI: full-screen remote, floating self-view, glass controls.
 */
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  VideoOff, Video, MicOff, Mic, PhoneOff, User, Copy, Link2,
  Maximize2, Minimize2
} from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';
import { Button } from '@/components/ui/button';
import { loadAgoraRtc } from '@/lib/agoraLazy';

function RemoteTile({ user, isFocused }) {
  const containerRef = useRef(null);
  useEffect(() => {
    if (containerRef.current && user.videoTrack) {
      user.videoTrack.play(containerRef.current);
    }
    return () => user.videoTrack?.stop();
  }, [user, user?.videoTrack]);
  return (
    <motion.div
      layout
      className={`relative rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 border-2 ${isFocused ? 'border-indigo-400 shadow-2xl shadow-indigo-500/30' : 'border-white/10'}`}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
    >
      <div ref={containerRef} className="w-full h-full min-h-[200px]" />
      {(!user.videoTrack || user.hasVideo === false) && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-900/40 to-purple-900/40">
          <div className="w-24 h-24 rounded-full bg-white/10 backdrop-blur flex items-center justify-center">
            <User className="w-12 h-12 text-white/70" />
          </div>
        </div>
      )}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
        <span className="px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur text-sm font-medium text-white">
          User {String(user.uid).slice(-4)}
        </span>
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-lg shadow-emerald-400/50" />
      </div>
    </motion.div>
  );
}

export default function VideoCallRoom() {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const user = useSyncStore((state) => state.user);
  const channelName = channelId || `call-${Date.now()}`;

  const [joined, setJoined] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [localTracks, setLocalTracks] = useState({ video: null, audio: null });
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [token, setToken] = useState(null);
  const [appId, setAppId] = useState(null);
  const [videoMuted, setVideoMuted] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [pipMode, setPipMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const localVideoRef = useRef(null);
  const inChannelRef = useRef(false);
  const agoraRef = useRef({ AgoraRTC: null, client: null });

  const uid = parseInt((user?.id || '').replace(/\D/g, '').slice(0, 9) || String(Date.now() % 100000), 10) || Math.floor(Math.random() * 100000);

  useEffect(() => {
    let mounted = true;
    async function fetchToken() {
      try {
        const res = await fetch(
          `/api/agora/token?channel=${encodeURIComponent(channelName)}&uid=${uid}&role=publisher`
        );
        const data = await res.json();
        if (mounted && data.token) {
          setToken(data.token);
          setAppId(data.appId);
        }
      } catch (e) {
        console.warn('Agora token fetch failed:', e);
      }
    }
    fetchToken();
    return () => { mounted = false; };
  }, [channelName, uid]);

  useEffect(() => {
    if (!joined) return;
    const rtcClient = agoraRef.current?.client;
    if (!rtcClient) return;
    const onUserPublished = async (agoraUser, mediaType) => {
      if (!inChannelRef.current) return;
      await rtcClient.subscribe(agoraUser, mediaType);
      setRemoteUsers((prev) => {
        if (prev.some((u) => u.uid === agoraUser.uid)) return prev;
        return [...prev, agoraUser];
      });
    };
    const onUserUnpublished = (agoraUser) => {
      agoraUser.videoTrack?.close();
      agoraUser.audioTrack?.close();
      setRemoteUsers((prev) => prev.filter((u) => u.uid !== agoraUser.uid));
    };
    rtcClient.on('user-published', onUserPublished);
    rtcClient.on('user-unpublished', onUserUnpublished);
    return () => {
      rtcClient.off('user-published', onUserPublished);
      rtcClient.off('user-unpublished', onUserUnpublished);
    };
  }, [joined]);

  const joinCall = async () => {
    if (!token || !appId) return;
    setConnecting(true);
    try {
      if (!agoraRef.current.AgoraRTC) {
        const AgoraRTC = await loadAgoraRtc();
        agoraRef.current.AgoraRTC = AgoraRTC;
        agoraRef.current.client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
      }
      const AgoraRTC = agoraRef.current.AgoraRTC;
      const rtcClient = agoraRef.current.client;
      await rtcClient.join(appId, channelName, token, uid);
      const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      const videoTrack = await AgoraRTC.createCameraVideoTrack();
      await rtcClient.publish([audioTrack, videoTrack]);
      setLocalTracks({ video: videoTrack, audio: audioTrack });
      if (localVideoRef.current) {
        videoTrack.play(localVideoRef.current);
      }
      inChannelRef.current = true;
      setJoined(true);
    } catch (err) {
      console.error('Join failed:', err);
    } finally {
      setConnecting(false);
    }
  };

  const leaveCall = async () => {
    inChannelRef.current = false;
    localTracks.video?.close();
    localTracks.audio?.close();
    setLocalTracks({ video: null, audio: null });
    const rtcClient = agoraRef.current?.client;
    if (rtcClient) await rtcClient.leave();
    setRemoteUsers([]);
    setJoined(false);
    navigate(-1);
  };

  const toggleVideo = () => {
    if (localTracks.video) {
      localTracks.video.setMuted(!videoMuted);
      setVideoMuted(!videoMuted);
    }
  };

  const toggleAudio = () => {
    if (localTracks.audio) {
      localTracks.audio.setMuted(!audioMuted);
      setAudioMuted(!audioMuted);
    }
  };

  const shareLink = () => {
    const url = `${window.location.origin}/call/${channelName}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!joined) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-purple-950/50 flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.25),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_80%_50%,rgba(168,85,247,0.15),transparent)]" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative w-full max-w-md rounded-3xl border border-white/10 bg-white/5 backdrop-blur-2xl p-8 shadow-2xl"
        >
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-6 shadow-lg shadow-indigo-500/30">
              <Video className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Join a video call</h1>
            <p className="text-gray-400 text-sm mb-6">Join or share this link so others can join the same call</p>
            <div className="w-full flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-4 py-3 mb-6">
              <Link2 className="w-4 h-4 text-gray-500 flex-shrink-0" />
              <span className="text-white/90 text-sm truncate flex-1">{channelName}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={shareLink}
                className="text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/20 rounded-lg"
                aria-label="Copy call link"
              >
                {copied ? <span className="text-xs text-emerald-400">Copied!</span> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
            <Button
              onClick={joinCall}
              disabled={!token || connecting}
              className="w-full py-6 text-lg rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:via-purple-400 hover:to-pink-400 text-white font-semibold shadow-lg shadow-indigo-500/30 transition-all"
            >
              {connecting ? (
                <span className="flex items-center gap-2">
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Connecting…
                </span>
              ) : (
                'Join call'
              )}
            </Button>
            {!token && (
              <p className="mt-4 text-sm text-amber-400">Configure Agora token API for video calls</p>
            )}
            <Button variant="ghost" className="mt-4 text-gray-500" onClick={() => navigate(-1)}>
              Back
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  const primaryRemote = remoteUsers[0];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col relative overflow-hidden">
      {/* Full-screen remote or placeholder */}
      <div className="flex-1 flex items-center justify-center p-4 min-h-0 relative">
        <AnimatePresence mode="wait">
          {primaryRemote ? (
            <motion.div
              key={primaryRemote.uid}
              className="w-full h-full max-w-5xl flex items-center justify-center rounded-2xl overflow-hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <RemoteTile user={primaryRemote} isFocused />
            </motion.div>
          ) : (
            <motion.div
              key="waiting"
              className="flex flex-col items-center justify-center text-gray-500"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="w-32 h-32 rounded-full bg-white/5 border-2 border-white/10 flex items-center justify-center mb-4">
                <User className="w-16 h-16 text-white/30" />
              </div>
              <p className="text-lg font-medium text-white/70">Waiting for others to join…</p>
              <p className="text-sm mt-1">Share the call link to invite someone</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating self-view PiP */}
        {localTracks.video && (
          <motion.div
            layout
            className={`absolute z-10 overflow-hidden rounded-2xl border-2 border-white/20 bg-slate-900 shadow-2xl ${pipMode ? 'bottom-24 right-4 w-56 h-40' : 'bottom-24 right-4 w-40 h-32 md:w-52 md:h-40'}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div ref={localVideoRef} className="w-full h-full bg-slate-800" />
            {videoMuted && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-800/90">
                <VideoOff className="w-10 h-10 text-white/60" />
              </div>
            )}
            <div className="absolute bottom-1 left-1 px-2 py-0.5 rounded-lg bg-black/50 text-xs text-white">You</div>
            <button
              type="button"
              onClick={() => setPipMode(!pipMode)}
              className="absolute top-1 right-1 p-1.5 rounded-lg bg-black/50 text-white/80 hover:bg-black/70"
              aria-label={pipMode ? 'Shrink' : 'Expand'}
            >
              {pipMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </motion.div>
        )}

        {/* Additional remotes (grid when 2+) */}
        {remoteUsers.length > 1 && (
          <div className="absolute top-4 left-4 right-4 flex gap-2 justify-center flex-wrap">
            {remoteUsers.slice(1, 5).map((u) => (
              <div key={u.uid} className="w-24 h-20 rounded-xl overflow-hidden border border-white/20 bg-slate-900">
                <RemoteTile user={u} isFocused={false} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Glass control bar */}
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="absolute bottom-0 left-0 right-0 p-4 pb-8 bg-gradient-to-t from-black/80 via-black/40 to-transparent backdrop-blur-xl"
      >
        <div className="max-w-md mx-auto flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={toggleVideo}
            className={`h-14 w-14 rounded-2xl border-2 transition-all ${videoMuted ? 'border-red-500/50 bg-red-500/20 text-red-400' : 'border-white/20 bg-white/10 text-white hover:bg-white/20'}`}
            aria-label={videoMuted ? 'Turn on camera' : 'Turn off camera'}
          >
            {videoMuted ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={toggleAudio}
            className={`h-14 w-14 rounded-2xl border-2 transition-all ${audioMuted ? 'border-red-500/50 bg-red-500/20 text-red-400' : 'border-white/20 bg-white/10 text-white hover:bg-white/20'}`}
            aria-label={audioMuted ? 'Unmute' : 'Mute'}
          >
            {audioMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </Button>
          <Button
            size="icon"
            onClick={leaveCall}
            className="h-16 w-16 rounded-2xl bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30"
            aria-label="End call"
          >
            <PhoneOff className="w-7 h-7" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
