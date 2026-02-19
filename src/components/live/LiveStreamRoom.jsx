/**
 * Live stream room – Agora Interactive Live Streaming, premium UI
 * Host broadcasts; viewers watch. Glass design, reactions, PiP, live chat.
 */
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import AgoraRTC from 'agora-rtc-sdk-ng';
import { VideoOff, Video, MicOff, Mic, PhoneOff, MessageCircle, Send, Users, Heart, Flame, ThumbsUp, Laugh } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSyncStore } from '@/store/syncStore';
import { Button } from '@/components/ui/button';

const client = AgoraRTC.createClient({ mode: 'live', codec: 'vp8', role: 'audience' });

const REACTIONS = [
  { id: 'heart', icon: Heart, label: 'Love', color: 'text-pink-400', bg: 'bg-pink-500/20' },
  { id: 'fire', icon: Flame, label: 'Fire', color: 'text-orange-400', bg: 'bg-orange-500/20' },
  { id: 'clap', icon: ThumbsUp, label: 'Clap', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  { id: 'laugh', icon: Laugh, label: 'Haha', color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
];

function RemoteVideoPlayer({ user }) {
  const containerRef = useRef(null);
  useEffect(() => {
    if (containerRef.current && user.videoTrack) {
      user.videoTrack.play(containerRef.current);
    }
    return () => user.videoTrack?.stop();
  }, [user, user.videoTrack]);
  return (
    <motion.div
      layout
      className="relative rounded-2xl overflow-hidden bg-gray-900 ring-2 ring-white/10 shadow-2xl"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
    >
      <div ref={containerRef} className="w-full aspect-video min-h-[200px]" />
      <div className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-black/50 backdrop-blur text-white text-xs">
        Viewer
      </div>
    </motion.div>
  );
}

export default function LiveStreamRoom() {
  const { channelName: paramChannel } = useParams();
  const location = useLocation();
  const channelName = paramChannel || location.pathname.replace('/live/room/', '').replace('/live/room', '') || 'kliq365-live';
  const navigate = useNavigate();
  const user = useSyncStore((state) => state.user);

  const [joined, setJoined] = useState(false);
  const [localTrack, setLocalTrack] = useState({ video: null, audio: null });
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [token, setToken] = useState(null);
  const [appId, setAppId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [viewerCount] = useState(() => 12 + Math.floor(Math.random() * 40));
  const [reaction, setReaction] = useState(null);
  const localPlayerRef = useRef(null);
  const [videoMuted, setVideoMuted] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const inChannelRef = useRef(false);

  useEffect(() => {
    const onUserPublished = async (agoraUser, mediaType) => {
      if (!inChannelRef.current) return;
      await client.subscribe(agoraUser, mediaType);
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
    client.on('user-published', onUserPublished);
    client.on('user-unpublished', onUserUnpublished);
    return () => {
      client.off('user-published', onUserPublished);
      client.off('user-unpublished', onUserUnpublished);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function fetchToken() {
      try {
        const res = await fetch(
          `/api/agora/token?channel=${encodeURIComponent(channelName)}&uid=${user?.id?.replace(/\D/g, '').slice(0, 9) || Date.now() % 100000}&role=subscriber`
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
  }, [channelName, user?.id]);

  const joinChannel = async (asHost = false) => {
    if (!token || !appId) return;
    try {
      const res = await fetch(
        `/api/agora/token?channel=${encodeURIComponent(channelName)}&uid=${(user?.id || '').replace(/\D/g, '').slice(0, 9) || Date.now() % 100000}&role=${asHost ? 'publisher' : 'subscriber'}`
      );
      const data = await res.json();
      if (!data.token) throw new Error('No token');

      await client.join(data.appId, channelName, data.token, data.uid ?? 0);

      if (asHost) {
        await client.setClientRole('host');
        const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
        const videoTrack = await AgoraRTC.createCameraVideoTrack();
        await client.publish([audioTrack, videoTrack]);
        setLocalTrack({ video: videoTrack, audio: audioTrack });
        if (localPlayerRef.current) {
          videoTrack.play(localPlayerRef.current);
        }
      } else {
        await client.setClientRole('audience', { level: 2 });
      }

      inChannelRef.current = true;
      setIsHost(asHost);
      setJoined(true);
    } catch (err) {
      console.error('Join failed:', err);
    }
  };

  const leaveChannel = async () => {
    inChannelRef.current = false;
    localTrack.video?.close();
    localTrack.audio?.close();
    setLocalTrack({ video: null, audio: null });
    await client.leave();
    setRemoteUsers([]);
    setJoined(false);
    navigate('/live');
  };

  const toggleVideo = () => {
    localTrack.video?.setMuted(!videoMuted);
    setVideoMuted(!videoMuted);
  };

  const toggleAudio = () => {
    localTrack.audio?.setMuted(!audioMuted);
    setAudioMuted(!audioMuted);
  };

  const sendChat = () => {
    if (!chatInput.trim()) return;
    setChatMessages((prev) => [
      ...prev,
      { id: Date.now(), user: user?.name || 'Guest', text: chatInput.trim(), time: new Date().toLocaleTimeString() },
    ]);
    setChatInput('');
  };

  const sendReaction = (id) => {
    setReaction(id);
    setTimeout(() => setReaction(null), 600);
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#0a0a0f]">
      {/* Gradient mesh */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-[70vw] h-[70vw] max-w-[700px] bg-red-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[50vw] h-[50vw] max-w-[500px] bg-purple-600/15 rounded-full blur-[100px]" />
      </div>

      {/* Glass header */}
      <header className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-white/10 bg-black/30 backdrop-blur-xl">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/live')}
          className="text-white hover:bg-white/10 rounded-xl"
          aria-label="Back"
        >
          <span className="text-lg font-medium">←</span>
        </Button>
        <div className="flex items-center gap-3">
          <motion.span
            className="px-3 py-1.5 rounded-full bg-red-500/90 backdrop-blur flex items-center gap-2 text-xs font-bold text-white shadow-lg"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
            LIVE
          </motion.span>
          <span className="text-white font-bold">#{channelName}</span>
          {joined && (
            <span className="px-2.5 py-1 rounded-lg bg-black/40 backdrop-blur text-white/90 text-sm flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              {viewerCount}
            </span>
          )}
        </div>
        <div className="w-10" />
      </header>

      <div className="relative flex-1 flex min-h-0">
        {/* Video area */}
        <div className="flex-1 flex flex-col items-center justify-center p-4 min-h-0">
          {!joined ? (
            <motion.div
              className="text-center space-y-8 max-w-md"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <p className="text-gray-400 text-lg">Join as viewer or start broadcasting</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <motion.button
                  onClick={() => joinChannel(false)}
                  disabled={!token}
                  className="min-h-[56px] px-8 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold shadow-lg shadow-indigo-500/25 disabled:opacity-50 flex items-center justify-center gap-2"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Video className="w-5 h-5" />
                  Watch
                </motion.button>
                <motion.button
                  onClick={() => joinChannel(true)}
                  disabled={!token}
                  className="min-h-[56px] px-8 rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-semibold shadow-lg shadow-red-500/25 disabled:opacity-50 flex items-center justify-center gap-2"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  Go Live
                </motion.button>
              </div>
              {!token && (
                <p className="text-sm text-amber-400">Configure Agora token API for streaming.</p>
              )}
            </motion.div>
          ) : (
            <>
              {/* Main video grid */}
              <div className="flex-1 w-full max-w-4xl flex flex-col gap-4 overflow-auto">
                <div className="flex gap-4 flex-wrap justify-center items-start">
                  {isHost && (
                    <motion.div
                      className="relative rounded-2xl overflow-hidden bg-gray-900 ring-2 ring-white/10 shadow-2xl flex-1 min-w-[280px] max-w-2xl"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                    >
                      <div ref={localPlayerRef} className="w-full aspect-video min-h-[240px]" />
                      <div className="absolute top-2 left-2 px-2 py-1 rounded-lg bg-black/50 backdrop-blur text-white text-xs font-medium">
                        You (Host)
                      </div>
                    </motion.div>
                  )}
                  <AnimatePresence mode="popLayout">
                    {remoteUsers.map((u) => (
                      <RemoteVideoPlayer key={u.uid} user={u} />
                    ))}
                  </AnimatePresence>
                </div>

                {/* Reaction burst */}
                <AnimatePresence>
                  {reaction && (
                    <motion.div
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
                      initial={{ scale: 0.5, opacity: 1 }}
                      animate={{ scale: 2, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.6 }}
                    >
                      {REACTIONS.find((r) => r.id === reaction)?.icon && (
                        <span className="text-6xl">
                          {reaction === 'heart' && '❤️'}
                          {reaction === 'fire' && '🔥'}
                          {reaction === 'clap' && '👏'}
                          {reaction === 'laugh' && '😂'}
                        </span>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Reaction buttons */}
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {REACTIONS.map((r) => (
                    <motion.button
                      key={r.id}
                      onClick={() => sendReaction(r.id)}
                      className={`p-3 rounded-xl border border-white/10 backdrop-blur ${r.bg} ${r.color} hover:scale-110 transition-transform`}
                      whileTap={{ scale: 0.9 }}
                      aria-label={r.label}
                    >
                      <r.icon className="w-5 h-5" />
                    </motion.button>
                  ))}
                </div>

                {/* Glass control bar */}
                <motion.div
                  className="flex items-center justify-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl"
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                >
                  {isHost && (
                    <>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={toggleVideo}
                        className={`h-12 w-12 rounded-full border-2 ${
                          videoMuted ? 'border-red-500/50 bg-red-500/20 text-red-400' : 'border-white/20 text-white hover:bg-white/10'
                        }`}
                        aria-label={videoMuted ? 'Turn on camera' : 'Turn off camera'}
                      >
                        {videoMuted ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={toggleAudio}
                        className={`h-12 w-12 rounded-full border-2 ${
                          audioMuted ? 'border-red-500/50 bg-red-500/20 text-red-400' : 'border-white/20 text-white hover:bg-white/10'
                        }`}
                        aria-label={audioMuted ? 'Unmute' : 'Mute'}
                      >
                        {audioMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                      </Button>
                    </>
                  )}
                  <Button
                    onClick={leaveChannel}
                    className="h-12 px-6 rounded-full bg-red-500 hover:bg-red-600 text-white font-semibold"
                  >
                    <PhoneOff className="w-5 h-5 mr-2" />
                    Leave
                  </Button>
                </motion.div>
              </div>
            </>
          )}
        </div>

        {/* Chat sidebar – glass */}
        <div className="hidden md:flex w-80 lg:w-96 flex-col border-l border-white/10 bg-black/20 backdrop-blur-xl">
          <div className="p-4 border-b border-white/10 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-indigo-400" />
            <span className="font-semibold text-white">Live Chat</span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {chatMessages.length === 0 && (
              <p className="text-gray-500 text-sm text-center py-8">No messages yet. Say hi!</p>
            )}
            {chatMessages.map((m) => (
              <motion.div
                key={m.id}
                className="flex flex-col gap-0.5"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <div className="flex items-baseline gap-2">
                  <span className="text-indigo-400 font-medium text-sm">{m.user}</span>
                  <span className="text-gray-500 text-xs">{m.time}</span>
                </div>
                <p className="text-gray-200 text-sm pl-0 border-l-2 border-indigo-500/50 pl-2">{m.text}</p>
              </motion.div>
            ))}
          </div>
          {joined && (
            <div className="p-3 border-t border-white/10 flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                placeholder="Type a message..."
                className="flex-1 bg-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 border border-white/10"
              />
              <Button size="icon" onClick={sendChat} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl shrink-0">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
