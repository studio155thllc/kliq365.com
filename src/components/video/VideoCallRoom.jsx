/**
 * Video Call Room – 1:1 or group video calls (Agora RTC mode)
 * Premium UI: full-screen grid, floating self PiP, glass controls, call timer.
 */
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import AgoraRTC from 'agora-rtc-sdk-ng';
import { VideoOff, Video, MicOff, Mic, PhoneOff, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSyncStore } from '@/store/syncStore';
import { Button } from '@/components/ui/button';

// RTC client for video calls (communication mode – everyone publishes and subscribes)
const rtcClient = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function RemoteVideoTile({ user, isSpeaking }) {
  const containerRef = useRef(null);
  useEffect(() => {
    if (!containerRef.current || !user.videoTrack) return;
    user.videoTrack.play(containerRef.current);
    return () => user.videoTrack?.stop();
  }, [user, user.videoTrack]);
  return (
    <motion.div
      layout
      className="relative w-full h-full min-h-[200px] rounded-2xl overflow-hidden bg-gray-900 ring-2 ring-white/10"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
    >
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />
      {(!user.videoTrack || user.hasVideo === false) && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-900/80 to-purple-900/80">
          <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center">
            <User className="w-10 h-10 text-white/80" />
          </div>
        </div>
      )}
      <div className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-black/50 backdrop-blur text-white text-xs font-medium">
        User {user.uid}
      </div>
      {isSpeaking && (
        <div className="absolute inset-0 ring-4 ring-green-400/60 rounded-2xl pointer-events-none animate-pulse" />
      )}
    </motion.div>
  );
}

export default function VideoCallRoom() {
  const { channelId: paramChannelId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const user = useSyncStore((state) => state.user);
  const channelName = paramChannelId || location.pathname.replace(/^\/call\/?/, '').split('/')[0] || `call-${Date.now()}`;

  const [joined, setJoined] = useState(false);
  const [localVideoTrack, setLocalVideoTrack] = useState(null);
  const [localAudioTrack, setLocalAudioTrack] = useState(null);
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [token, setToken] = useState(null);
  const [appId, setAppId] = useState(null);
  const [videoMuted, setVideoMuted] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const localPlayerRef = useRef(null);
  const inChannelRef = useRef(false);
  const timerRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    let gotToken = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/agora/token?channel=${encodeURIComponent(channelName)}&uid=${(user?.id || '').replace(/\D/g, '').slice(0, 9) || 0}&role=publisher`
        );
        const data = await res.json();
        if (mounted && data.token && data.appId) {
          setToken(data.token);
          setAppId(data.appId);
          gotToken = true;
        }
      } catch (e) {
        console.warn('Agora token fetch failed, trying env fallback:', e);
      }
      // Fallback: use VITE_AGORA_APP_ID for testing mode (no token required)
      if (mounted && !gotToken) {
        const envAppId = import.meta.env.VITE_AGORA_APP_ID;
        if (envAppId) {
          setAppId(envAppId);
          setToken(null); // Testing mode uses null token
        }
      }
    })();
    return () => { mounted = false; };
  }, [channelName, user?.id]);

  useEffect(() => {
    const onUserPublished = async (agoraUser, mediaType) => {
      if (!inChannelRef.current) return;
      await rtcClient.subscribe(agoraUser, mediaType);
      setRemoteUsers((prev) => {
        if (prev.some((u) => u.uid === agoraUser.uid)) return prev;
        return [...prev, agoraUser];
      });
    };
    const onUserUnpublished = (agoraUser) => {
      setRemoteUsers((prev) => prev.filter((u) => u.uid !== agoraUser.uid));
    };
    rtcClient.on('user-published', onUserPublished);
    rtcClient.on('user-unpublished', onUserUnpublished);
    return () => {
      rtcClient.off('user-published', onUserPublished);
      rtcClient.off('user-unpublished', onUserUnpublished);
    };
  }, []);

  useEffect(() => {
    if (!joined) return;
    timerRef.current = setInterval(() => setCallDuration((s) => s + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [joined]);

  const joinCall = async () => {
    if (!appId) return;
    // Token can be null for Agora testing mode
    try {
      const uid = (user?.id || '').replace(/\D/g, '').slice(0, 9) || 0;
      await rtcClient.join(appId, channelName, token || null, uid);
      const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      const videoTrack = await AgoraRTC.createCameraVideoTrack();
      await rtcClient.publish([audioTrack, videoTrack]);
      setLocalVideoTrack(videoTrack);
      setLocalAudioTrack(audioTrack);
      if (localPlayerRef.current) videoTrack.play(localPlayerRef.current);
      inChannelRef.current = true;
      setJoined(true);
    } catch (err) {
      console.error('Join call failed:', err);
    }
  };

  const leaveCall = async () => {
    inChannelRef.current = false;
    localVideoTrack?.close();
    localAudioTrack?.close();
    setLocalVideoTrack(null);
    setLocalAudioTrack(null);
    await rtcClient.leave();
    setRemoteUsers([]);
    setJoined(false);
    navigate(-1);
  };

  const toggleVideo = () => {
    if (localVideoTrack) {
      localVideoTrack.setMuted(!videoMuted);
      setVideoMuted(!videoMuted);
    }
  };

  const toggleAudio = () => {
    if (localAudioTrack) {
      localAudioTrack.setMuted(!audioMuted);
      setAudioMuted(!audioMuted);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#0a0a0f]">
      {/* Gradient mesh background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[80vw] h-[80vw] max-w-[800px] bg-indigo-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[60vw] h-[60vw] max-w-[600px] bg-purple-600/20 rounded-full blur-[100px]" />
      </div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-white/10 bg-black/20 backdrop-blur-xl">
        <Button
          variant="ghost"
          size="icon"
          onClick={leaveCall}
          className="text-white hover:bg-white/10 rounded-xl"
          aria-label="Back"
        >
          <PhoneOff className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-3">
          <span className="text-white font-semibold">#{channelName}</span>
          {joined && (
            <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-sm font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              {formatDuration(callDuration)}
            </span>
          )}
        </div>
        <div className="w-10" />
      </header>

      {/* Main content */}
      <main className="relative flex-1 flex flex-col min-h-0 p-4">
        {!joined ? (
          <motion.div
            className="flex-1 flex flex-col items-center justify-center gap-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="text-center space-y-2">
              <h1 className="text-2xl md:text-3xl font-bold text-white">Video call room</h1>
              <p className="text-gray-400">Join to start the call. Share the link to invite others.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={joinCall}
                disabled={!appId}
                className="min-w-[180px] h-14 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold text-lg shadow-lg shadow-green-500/25"
              >
                Join call
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate(-1)}
                className="min-w-[180px] h-14 rounded-2xl border-white/20 text-white hover:bg-white/10"
              >
                Cancel
              </Button>
            </div>
            {!appId && (
              <p className="text-sm text-amber-400">Set VITE_AGORA_APP_ID in .env.local for video calls.</p>
            )}
            {appId && !token && (
              <p className="text-sm text-gray-500">Using Agora testing mode (no token).</p>
            )}
          </motion.div>
        ) : (
          <>
            {/* Video grid – remote users */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 min-h-0 overflow-auto">
              <AnimatePresence mode="popLayout">
                {remoteUsers.length === 0 && (
                  <motion.div
                    className="col-span-full flex items-center justify-center rounded-2xl bg-white/5 border border-white/10"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <p className="text-gray-500">Waiting for others to join… Share the room link.</p>
                  </motion.div>
                )}
                {remoteUsers.map((u) => (
                  <RemoteVideoTile key={u.uid} user={u} isSpeaking={false} />
                ))}
              </AnimatePresence>
            </div>

            {/* Self PiP */}
            <motion.div
              className="absolute bottom-24 right-4 w-40 h-32 md:w-52 md:h-40 rounded-2xl overflow-hidden bg-gray-900 border-2 border-white/20 shadow-2xl"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <div ref={localPlayerRef} className="w-full h-full mirror" />
              {videoMuted && (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-900/90 to-purple-900/90">
                  <VideoOff className="w-12 h-12 text-white/80" />
                </div>
              )}
              <div className="absolute bottom-1 left-1 px-2 py-0.5 rounded bg-black/50 text-white text-xs">You</div>
            </motion.div>

            {/* Glass control bar */}
            <motion.div
              className="relative z-20 mt-4 flex items-center justify-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Button
                variant="outline"
                size="icon"
                onClick={toggleVideo}
                className={`h-14 w-14 rounded-full border-2 transition-all ${
                  videoMuted ? 'border-red-500/50 bg-red-500/20 text-red-400' : 'border-white/20 text-white hover:bg-white/10'
                }`}
                aria-label={videoMuted ? 'Turn on camera' : 'Turn off camera'}
              >
                {videoMuted ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={toggleAudio}
                className={`h-14 w-14 rounded-full border-2 transition-all ${
                  audioMuted ? 'border-red-500/50 bg-red-500/20 text-red-400' : 'border-white/20 text-white hover:bg-white/10'
                }`}
                aria-label={audioMuted ? 'Unmute' : 'Mute'}
              >
                {audioMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </Button>
              <Button
                onClick={leaveCall}
                className="h-14 w-14 rounded-full bg-red-500 hover:bg-red-600 text-white"
                aria-label="End call"
              >
                <PhoneOff className="w-6 h-6" />
              </Button>
            </motion.div>
          </>
        )}
      </main>
    </div>
  );
}
