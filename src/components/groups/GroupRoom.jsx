/**
 * Group Room - Bigo-style: streaming, video chat, voice, + live text chat
 * Multi-participant Agora room with dialog and optional video.
 */
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  VideoOff, Video, MicOff, Mic, PhoneOff, MessageCircle, Send, Users,
  Radio, ChevronLeft, Crown, Sparkles, Gift, Share2, Settings2, PictureInPicture
} from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';
import { seedGroups, seedUsers } from '@/data';
import { Button } from '@/components/ui/button';
import { loadAgoraRtc } from '@/lib/agoraLazy';
import { useNavigatorOnline, useBeforeUnloadWhen } from '@/hooks/useRealtimeMediaGuards';
import {
  requestPiPFromContainer,
  setCallMediaSessionMetadata,
  clearCallMediaSessionMetadata,
} from '@/lib/realtimeMediaHelpers';

function RemoteVideoPlayer({ user, isHost }) {
  const containerRef = useRef(null);
  useEffect(() => {
    if (containerRef.current && user.videoTrack) {
      user.videoTrack.play(containerRef.current);
    }
    return () => user.videoTrack?.stop();
  }, [user, user.videoTrack]);
  return (
    <div className="relative aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-900/50 to-purple-900/50 border-2 border-white/20 shadow-xl shadow-indigo-500/10">
      <div ref={containerRef} className="w-full h-full" />
      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
        <div className="px-3 py-1.5 rounded-xl bg-black/70 backdrop-blur-md text-xs font-semibold flex items-center gap-2 text-white">
          {isHost && <Crown className="w-3.5 h-3.5 text-amber-400" />}
          <span>User {String(user.uid).slice(-4)}</span>
        </div>
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
      </div>
    </div>
  );
}

export default function GroupRoom() {
  const { slug: paramSlug } = useParams();
  const location = useLocation();
  const slug = paramSlug || (location.pathname || '').replace(/^\/groups\/room\/?/, '').split('/')[0] || null;
  const navigate = useNavigate();
  const user = useSyncStore((state) => state.user);
  const storeGroups = useSyncStore((state) => state.groups) || [];
  const allGroups = [...storeGroups.map((g) => ({ ...g, slug: g.slug || g.name?.toLowerCase().replace(/\s+/g, '-') })), ...seedGroups];
  const group = allGroups.find((g) => g.slug === slug) || {
    id: slug,
    name: slug?.replace(/-/g, ' ') || 'New Room',
    slug: slug,
    type: 'video_chat',
    cover: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800',
    avatar: null,
    member_count: 0,
    viewers: 0,
    is_live: true,
    category: 'Social',
  };

  const [joined, setJoined] = useState(false);
  const [localTrack, setLocalTrack] = useState({ video: null, audio: null });
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [token, setToken] = useState(null);
  const [appId, setAppId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [videoMuted, setVideoMuted] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [participantCount, setParticipantCount] = useState(group.viewers || 1);
  const localPlayerRef = useRef(null);
  const videoStageRef = useRef(null);
  const agoraRef = useRef({ AgoraRTC: null, client: null });
  const [agoraConnectionState, setAgoraConnectionState] = useState('DISCONNECTED');
  const online = useNavigatorOnline();

  useBeforeUnloadWhen(joined, 'You are in a group room. Leave before closing this tab.');
  const channelName = `group-${group.slug || 'default'}`;
  const agoraUid = parseInt((user?.id || '').replace(/\D/g, '').slice(0, 9) || String(Date.now() % 100000), 10) || Math.floor(Math.random() * 100000);

  useEffect(() => {
    let mounted = true;
    async function fetchToken() {
      try {
        const res = await fetch(
          `/api/agora/token?channel=${encodeURIComponent(channelName)}&uid=${agoraUid}&role=publisher`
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

  const joinChannel = async (withVideo = true) => {
    if (!token || !appId) return;
    try {
      if (!agoraRef.current.AgoraRTC) {
        const AgoraRTC = await loadAgoraRtc();
        agoraRef.current.AgoraRTC = AgoraRTC;
        agoraRef.current.client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
      }
      const AgoraRTC = agoraRef.current.AgoraRTC;
      const client = agoraRef.current.client;

      await client.join(appId, channelName, token, agoraUid);
      await client.setClientRole('host'); // All can publish in rtc mode

      const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      let videoTrack = null;
      if (withVideo && group.type !== 'voice') {
        videoTrack = await AgoraRTC.createCameraVideoTrack();
      }
      await client.publish([audioTrack, ...(videoTrack ? [videoTrack] : [])]);
      setLocalTrack({ video: videoTrack, audio: audioTrack });
      if (videoTrack && localPlayerRef.current) {
        videoTrack.play(localPlayerRef.current);
      }
      setIsHost(true);
      setJoined(true);
      setParticipantCount((c) => c + 1);
      setCallMediaSessionMetadata({
        title: 'Group room',
        subtitle: group.name || channelName,
      });
    } catch (err) {
      console.error('Join failed:', err);
    }
  };

  useEffect(() => {
    if (!joined) return;
    const client = agoraRef.current?.client;
    if (!client) return;
    const onUserPublished = async (agoraUser, mediaType) => {
      await client.subscribe(agoraUser, mediaType);
      setRemoteUsers((prev) => {
        if (prev.find((u) => u.uid === agoraUser.uid)) return prev;
        return [...prev, agoraUser];
      });
      setParticipantCount((c) => c + 1);
    };
    const onUserUnpublished = (agoraUser) => {
      agoraUser.videoTrack?.close();
      agoraUser.audioTrack?.close();
      setRemoteUsers((prev) => prev.filter((u) => u.uid !== agoraUser.uid));
      setParticipantCount((c) => Math.max(1, c - 1));
    };

    const onConnectionStateChange = (curState) => {
      setAgoraConnectionState(curState);
    };
    client.on('user-published', onUserPublished);
    client.on('user-unpublished', onUserUnpublished);
    client.on('connection-state-change', onConnectionStateChange);
    setAgoraConnectionState(client.connectionState || 'CONNECTED');

    return () => {
      client.off('user-published', onUserPublished);
      client.off('user-unpublished', onUserUnpublished);
      client.off('connection-state-change', onConnectionStateChange);
    };
  }, [joined]);

  const leaveChannel = async () => {
    clearCallMediaSessionMetadata();
    localTrack.video?.close();
    localTrack.audio?.close();
    const client = agoraRef.current?.client;
    if (client) await client.leave();
    setJoined(false);
    setLocalTrack({ video: null, audio: null });
    setRemoteUsers([]);
    navigate('/groups');
  };

  useEffect(() => {
    return () => {
      clearCallMediaSessionMetadata();
      agoraRef.current?.client?.leave().catch(() => {});
    };
  }, []);

  const toggleVideo = () => {
    if (localTrack.video) {
      localTrack.video.setMuted(!videoMuted);
      setVideoMuted(!videoMuted);
    }
  };

  const toggleAudio = () => {
    localTrack.audio?.setMuted(!audioMuted);
    setAudioMuted(!audioMuted);
  };

  const sendChat = () => {
    if (!chatInput.trim()) return;
    const msg = {
      id: Date.now(),
      user: user?.name || 'Guest',
      username: user?.username,
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setChatMessages((prev) => [...prev, msg]);
    setChatInput('');
  };

  const adminUser = seedUsers.find((u) => u.username === group.admin);
  const canShowVideo = group.type !== 'voice';

  const showReconnectBanner =
    joined &&
    (agoraConnectionState === 'RECONNECTING' || agoraConnectionState === 'CONNECTING');

  const handlePiP = async () => {
    const stage = videoStageRef.current;
    const local = localPlayerRef.current;
    const ok = stage && (await requestPiPFromContainer(stage));
    if (!ok && local) await requestPiPFromContainer(local);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      {/* Header - Bigo-style premium */}
      {joined && !online && (
        <div className="px-4 py-2 text-center text-sm font-medium bg-red-600 text-white z-50" role="alert">
          No network connection. Voice and video may stop until you reconnect.
        </div>
      )}
      {showReconnectBanner && (
        <div className="px-4 py-2 text-center text-sm font-medium bg-amber-600/95 text-white z-50" role="status">
          Reconnecting to room…
        </div>
      )}
      <header className="h-16 flex items-center justify-between px-4 md:px-6 border-b border-white/10 bg-gradient-to-r from-black/80 via-indigo-950/30 to-purple-950/30 backdrop-blur-xl shadow-lg shadow-black/20">
        <button
          onClick={() => (joined ? leaveChannel() : navigate('/groups'))}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
          <span className="hidden sm:inline">Back</span>
        </button>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            {group.avatar ? (
              <img src={group.avatar} alt="" className="w-10 h-10 rounded-xl object-cover border-2 border-indigo-500/50" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            )}
            <div>
              <h1 className="font-bold text-lg">{group.name}</h1>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <Users className="w-3 h-3" />
                {participantCount} in room · {group.category}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <motion.span
              className="px-3 py-1 rounded-full bg-red-500/20 text-red-400 text-xs font-bold flex items-center gap-1"
              animate={{ opacity: [1, 0.7, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              LIVE
            </motion.span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
            <Share2 className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
            <Gift className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Main: Video grid + Chat */}
      <div className="flex-1 flex min-h-0">
        {/* Video area - Bigo-style immersive */}
        <div className="flex-1 flex flex-col p-4 md:p-6 bg-gradient-to-br from-black via-indigo-950/20 to-purple-950/30 min-h-0">
          {!joined ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <div
                className="relative w-full max-w-3xl aspect-video rounded-3xl overflow-hidden mb-6 border-2 border-white/10"
                style={{ boxShadow: '0 25px 80px -20px rgba(99, 102, 241, 0.4), 0 0 0 1px rgba(255,255,255,0.05)' }}
              >
                <img src={group.cover} alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div>
                    <p className="text-2xl font-bold">{group.name}</p>
                    <p className="text-sm text-gray-400">{group.description || `${group.category} group`}</p>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/50 backdrop-blur">
                    <Users className="w-4 h-4" />
                    <span>{group.member_count?.toLocaleString() || 0} members</span>
                  </div>
                </div>
              </div>
              <p className="text-gray-400 mb-6">Join to stream, video chat, and converse with the group</p>
              <div className="flex gap-4">
                {canShowVideo && (
                  <Button
                    onClick={() => joinChannel(true)}
                    disabled={!token}
                    className="px-8 py-6 text-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-2xl shadow-lg shadow-indigo-500/30"
                  >
                    <Video className="w-6 h-6 mr-2" />
                    Join with Video
                  </Button>
                )}
                <Button
                  onClick={() => joinChannel(false)}
                  disabled={!token}
                  className={`px-8 py-6 text-lg rounded-2xl ${canShowVideo ? 'bg-white/10 hover:bg-white/20 border border-white/20' : 'bg-gradient-to-r from-indigo-600 to-purple-600'}`}
                >
                  <Mic className="w-6 h-6 mr-2" />
                  {group.type === 'voice' ? 'Join Voice' : 'Join Voice Only'}
                </Button>
              </div>
              {!token && (
                <p className="mt-4 text-sm text-amber-400">Configure Agora for real-time video/voice</p>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Video grid - Bigo 4/6/9 seat style */}
              <div
                ref={videoStageRef}
                className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-5 min-h-0 content-start overflow-auto p-1"
              >
                {canShowVideo && localTrack.video && (
                  <div className="relative aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-900/50 to-purple-900/50 border-2 border-indigo-500/60 shadow-xl shadow-indigo-500/20">
                    <div ref={localPlayerRef} className="w-full h-full" />
                    <div className="absolute bottom-2 left-2 px-2 py-1 rounded-lg bg-black/60 text-xs font-medium flex items-center gap-1">
                      <Crown className="w-3 h-3 text-amber-400" />
                      <span>You</span>
                    </div>
                  </div>
                )}
                {remoteUsers.map((u) => (
                  <RemoteVideoPlayer key={u.uid} user={u} isHost={false} />
                ))}
              </div>
              {/* Controls */}
              <div className="flex items-center justify-center gap-3 mt-4 py-3 flex-wrap">
                {typeof document !== 'undefined' &&
                  document.pictureInPictureEnabled &&
                  canShowVideo &&
                  (localTrack.video || remoteUsers.length > 0) && (
                    <Button
                      variant="outline"
                      size="lg"
                      type="button"
                      onClick={handlePiP}
                      className="border-white/20 text-white rounded-xl"
                      aria-label="Picture in picture"
                      title="Pop out video"
                    >
                      <PictureInPicture className="w-5 h-5" />
                    </Button>
                  )}
                {canShowVideo && localTrack.video && (
                  <Button variant="outline" size="lg" onClick={toggleVideo} className="border-white/20 text-white rounded-xl">
                    {videoMuted ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                  </Button>
                )}
                <Button variant="outline" size="lg" onClick={toggleAudio} className="border-white/20 text-white rounded-xl">
                  {audioMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </Button>
                <Button onClick={leaveChannel} className="bg-red-600 hover:bg-red-700 rounded-xl">
                  <PhoneOff className="w-5 h-5 mr-2" />
                  Leave
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Chat sidebar - Bigo-style live dialog */}
        <div className="w-80 lg:w-[420px] border-l border-white/10 flex flex-col bg-gradient-to-b from-black/40 to-indigo-950/30 hidden md:flex">
          <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/20">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-500/20">
                <MessageCircle className="w-5 h-5 text-indigo-400" />
              </div>
              <span className="font-bold text-lg">Live Chat</span>
            </div>
            <div className="flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-gray-400">Conversate</span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/20">
            {chatMessages.length === 0 && (
              <div className="text-center py-12">
                <MessageCircle className="w-12 h-12 text-gray-600 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No messages yet.</p>
                <p className="text-gray-600 text-xs mt-1">Say hi to start the conversation!</p>
              </div>
            )}
            {chatMessages.map((m) => (
              <div key={m.id} className="flex gap-3 items-start group">
                <span className="text-indigo-400 font-semibold shrink-0 text-sm">{m.user}</span>
                <span className="text-gray-200 text-sm flex-1 break-words">{m.text}</span>
                <span className="text-gray-600 text-xs shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">{m.time}</span>
              </div>
            ))}
          </div>
          <div className="p-4 border-t border-white/10 bg-black/30">
            <div className="flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                placeholder="Type a message to converse..."
                className="flex-1 bg-white/10 hover:bg-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
              />
              <Button size="icon" onClick={sendChat} className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 rounded-xl shrink-0 shadow-lg shadow-indigo-500/30">
                <Send className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile chat bar - dialog & video chat controls when joined */}
      {joined && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black via-black/95 to-transparent backdrop-blur-xl border-t border-white/10 flex gap-2">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendChat()}
            placeholder="Conversate..."
            className="flex-1 bg-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <Button size="sm" onClick={sendChat} className="bg-gradient-to-r from-indigo-500 to-purple-500 shrink-0 px-4">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
