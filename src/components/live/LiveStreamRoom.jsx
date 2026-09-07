/**
 * Live stream room - Agora video + chat
 * Host broadcasts; viewers watch. Chat alongside.
 */
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { VideoOff, Video, MicOff, Mic, PhoneOff, MessageCircle, Send, PictureInPicture } from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';
import { Button } from '@/components/ui/button';
import { loadAgoraRtc } from '@/lib/agoraLazy';
import { useNavigatorOnline, useBeforeUnloadWhen } from '@/hooks/useRealtimeMediaGuards';
import {
  requestPiPFromContainer,
  setCallMediaSessionMetadata,
  clearCallMediaSessionMetadata,
} from '@/lib/realtimeMediaHelpers';
import LiveGiftPanel from '@/components/live/LiveGiftPanel';

function RemoteVideoPlayer({ user }) {
  const containerRef = useRef(null);
  useEffect(() => {
    if (containerRef.current && user.videoTrack) {
      user.videoTrack.play(containerRef.current);
    }
    return () => user.videoTrack?.stop();
  }, [user, user.videoTrack]);
  return (
    <div ref={containerRef} className="w-64 h-48 rounded-xl overflow-hidden bg-gray-800" />
  );
}

export default function LiveStreamRoom() {
  const { channelName: paramChannel } = useParams();
  const location = useLocation();
  const pathChannel = (location.pathname || '').replace(/^\/live\/room\/?/, '').split('/')[0];
  const channelName = paramChannel || pathChannel || 'kliq365-live';
  const navigate = useNavigate();
  const user = useSyncStore((state) => state.user);
  const [joined, setJoined] = useState(false);
  const [localTrack, setLocalTrack] = useState({ video: null, audio: null });
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [token, setToken] = useState(null);
  const [appId, setAppId] = useState(() => import.meta.env.VITE_AGORA_APP_ID || null);
  const [joinError, setJoinError] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const localPlayerRef = useRef(null);
  const videoStageRef = useRef(null);
  const [videoMuted, setVideoMuted] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [agoraConnectionState, setAgoraConnectionState] = useState('DISCONNECTED');
  const online = useNavigatorOnline();
  /** Loaded only when user taps Watch / Go Live (~1.5MB SDK). */
  const agoraRef = useRef({ AgoraRTC: null, client: null });

  useBeforeUnloadWhen(
    joined,
    'You are in a live stream. Leave before closing this tab.'
  );

  useEffect(() => {
    let mounted = true;
    async function fetchToken() {
      try {
        const res = await fetch(
          `/api/agora/token?channel=${encodeURIComponent(channelName)}&uid=${user?.id?.replace(/\D/g, '').slice(0, 9) || Date.now() % 100000}&role=subscriber`
        );
        const data = await res.json();
        if (mounted && data.appId) {
          setAppId(data.appId);
          if (data.token) setToken(data.token);
        }
      } catch (e) {
        console.warn('Agora token fetch failed:', e);
      }
    }
    fetchToken();
    return () => { mounted = false; };
  }, [channelName, user?.id]);

  const joinChannel = async (asHost = false) => {
    if (!appId) {
      setJoinError('Live video is not configured. Add Agora keys in Vercel (AGORA_APP_ID / AGORA_APP_CERTIFICATE).');
      return;
    }
    setJoinError('');
    try {
      if (!agoraRef.current.AgoraRTC) {
        const AgoraRTC = await loadAgoraRtc();
        agoraRef.current.AgoraRTC = AgoraRTC;
        agoraRef.current.client = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' });
      }
      const AgoraRTC = agoraRef.current.AgoraRTC;
      const client = agoraRef.current.client;

      const role = asHost ? 'host' : 'audience';
      const res = await fetch(
        `/api/agora/token?channel=${encodeURIComponent(channelName)}&uid=${(user?.id || '').replace(/\D/g, '').slice(0, 9) || Date.now() % 100000}&role=${asHost ? 'publisher' : 'subscriber'}`
      );
      const data = await res.json();
      await client.join(data.appId, channelName, data.token || null, data.uid);

      if (asHost) {
        await client.setClientRole('host');
        const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
        const videoTrack = await AgoraRTC.createCameraVideoTrack();
        await client.publish([audioTrack, videoTrack]);
        setLocalTrack({ video: videoTrack, audio: audioTrack });
        if (localPlayerRef.current) {
          videoTrack.play(localPlayerRef.current);
        }
      }

      if (!asHost) await client.setClientRole('audience');
      setIsHost(asHost);
      setJoined(true);
      setCallMediaSessionMetadata({
        title: asHost ? 'Live — broadcasting' : 'Live — watching',
        subtitle: `#${channelName}`,
      });
    } catch (err) {
      console.error('Join failed:', err);
      const msg = err?.message || String(err);
      if (/application not found|invalid.*app/i.test(msg)) {
        setJoinError('Live service App ID is invalid. Check AGORA_APP_ID in your deployment settings.');
      } else {
        setJoinError(msg || 'Could not join live stream. Allow camera/mic and try again.');
      }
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
    };
    const onUserUnpublished = (agoraUser) => {
      agoraUser.videoTrack?.close();
      agoraUser.audioTrack?.close();
      setRemoteUsers((prev) => prev.filter((u) => u.uid !== agoraUser.uid));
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
    navigate('/live');
  };

  useEffect(() => {
    return () => {
      clearCallMediaSessionMetadata();
      agoraRef.current?.client?.leave().catch(() => {});
    };
  }, []);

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
    const msg = {
      id: Date.now(),
      user: user?.name || 'Guest',
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString(),
    };
    setChatMessages((prev) => [...prev, msg]);
    setChatInput('');
  };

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
      {joined && !online && (
        <div className="px-4 py-2 text-center text-sm font-medium bg-red-600 text-white" role="alert">
          No network connection. The stream may buffer or stop until you reconnect.
        </div>
      )}
      {showReconnectBanner && (
        <div className="px-4 py-2 text-center text-sm font-medium bg-amber-600/95 text-white" role="status">
          Reconnecting to live stream…
        </div>
      )}
      {/* Header */}
      <header className="h-14 flex items-center justify-between px-4 border-b border-white/10">
        <button onClick={() => navigate('/live')} className="text-gray-400 hover:text-white">
          ← Back
        </button>
        <h1 className="font-bold">#{channelName}</h1>
        <div className="w-16" />
      </header>

      {/* Main: Video + Chat */}
      <div className="flex-1 flex min-h-0">
        {/* Video area */}
        <div className="flex-1 flex flex-col items-center justify-center p-4 bg-black/40">
          {!joined ? (
            <div className="text-center space-y-4">
              <p className="text-gray-400">Join stream or start broadcasting</p>
              <div className="flex gap-3 justify-center">
                <Button
                  onClick={() => joinChannel(false)}
                  disabled={!appId}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  Watch
                </Button>
                <Button
                  onClick={() => joinChannel(true)}
                  disabled={!appId}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Go Live
                </Button>
              </div>
              {joinError && (
                <p className="text-sm text-red-400 max-w-xs" role="alert">
                  {joinError}
                </p>
              )}
              {!appId && !joinError && (
                <p className="text-sm text-amber-400">
                  Configure AGORA_APP_ID and AGORA_APP_CERTIFICATE for streaming
                </p>
              )}
            </div>
          ) : (
            <>
              <div ref={videoStageRef} className="flex gap-4 flex-wrap justify-center max-w-4xl">
                {isHost && (
                  <div ref={localPlayerRef} className="w-64 h-48 rounded-xl overflow-hidden bg-gray-800" />
                )}
                {remoteUsers.map((u) => (
                  <RemoteVideoPlayer key={u.uid} user={u} />
                ))}
              </div>
              {(isHost || remoteUsers.length > 0) && typeof document !== 'undefined' && document.pictureInPictureEnabled && (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={handlePiP}
                  className="mt-4 border-white/20 text-white"
                  aria-label="Picture in picture"
                >
                  <PictureInPicture className="w-4 h-4 mr-2" />
                  Pop out video
                </Button>
              )}
              {isHost && (
                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={toggleVideo}
                    className="border-white/20 text-white"
                  >
                    {videoMuted ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={toggleAudio}
                    className="border-white/20 text-white"
                  >
                    {audioMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </Button>
                </div>
              )}
              <Button
                onClick={leaveChannel}
                className="mt-4 bg-red-600 hover:bg-red-700"
              >
                <PhoneOff className="w-4 h-4 mr-2" />
                Leave
              </Button>
            </>
          )}
        </div>

        {/* Chat sidebar */}
        <div className="w-80 border-l border-white/10 flex flex-col">
          <div className="p-3 border-b border-white/10 flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            <span className="font-semibold">Live Chat</span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {chatMessages.length === 0 && (
              <p className="text-gray-500 text-sm">No messages yet. Say hi!</p>
            )}
            {chatMessages.map((m) => (
              <div key={m.id} className="text-sm">
                <span className="text-indigo-400 font-medium">{m.user}:</span>{' '}
                <span className="text-gray-200">{m.text}</span>
              </div>
            ))}
          </div>
          {joined && !isHost && user?.id && user.id !== 'guest' && (
            <div className="p-3 border-t border-white/10">
              <LiveGiftPanel
                toUsername={decodeURIComponent(String(channelName || '')).replace(/^@/, '')}
                channel={String(channelName || '')}
                onSent={(gift) => {
                  if (!gift) return;
                  setChatMessages((prev) => [
                    ...prev,
                    {
                      id: `gift-${gift.id}`,
                      user: 'Gift',
                      text: `${gift.emoji} ${gift.name} from @${gift.fromUsername}`,
                    },
                  ]);
                }}
              />
            </div>
          )}
          {joined && (
            <div className="p-3 border-t border-white/10 flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                placeholder="Type a message..."
                className="flex-1 bg-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <Button size="icon" onClick={sendChat} className="bg-indigo-600 hover:bg-indigo-700">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
