/**
 * useAgoraRTC - Agora RTC SDK integration hook
 * Supports video calls, screen sharing, and live streaming
 */
import { useState, useEffect, useCallback, useRef } from 'react';

export const useAgoraRTC = ({ appId, channel, token, uid }) => {
  const [client, setClient] = useState(null);
  const [localTracks, setLocalTracks] = useState({
    audioTrack: null,
    videoTrack: null,
    screenTrack: null,
  });
  const [remoteUsers, setRemoteUsers] = useState(new Map());
  const [isJoined, setIsJoined] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const clientRef = useRef(null);
  const AgoraRTCRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    const loadSDK = async () => {
      try {
        const sdk = await import('agora-rtc-sdk-ng');
        if (mounted) {
          AgoraRTCRef.current = sdk.default || sdk;
        }
      } catch (err) {
        console.error('Failed to load Agora SDK:', err);
        setError('Failed to load video SDK');
      }
    };
    loadSDK();
    return () => { mounted = false; };
  }, []);

  const handleUserPublished = useCallback(async (user, mediaType) => {
    if (!clientRef.current) return;
    try {
      await clientRef.current.subscribe(user, mediaType);
      setRemoteUsers((prev) => {
        const updated = new Map(prev);
        const existing = updated.get(user.uid) || { uid: user.uid, hasAudio: false, hasVideo: false };
        if (mediaType === 'audio') {
          existing.audioTrack = user.audioTrack;
          existing.hasAudio = true;
          user.audioTrack?.play();
        } else if (mediaType === 'video') {
          existing.videoTrack = user.videoTrack;
          existing.hasVideo = true;
        }
        updated.set(user.uid, existing);
        return updated;
      });
    } catch (err) {
      console.error('Subscribe error:', err);
    }
  }, []);

  const handleUserUnpublished = useCallback((user, mediaType) => {
    setRemoteUsers((prev) => {
      const updated = new Map(prev);
      const existing = updated.get(user.uid);
      if (existing) {
        if (mediaType === 'audio') {
          existing.hasAudio = false;
          existing.audioTrack = undefined;
        } else if (mediaType === 'video') {
          existing.hasVideo = false;
          existing.videoTrack = undefined;
        }
        if (!existing.hasAudio && !existing.hasVideo) {
          updated.delete(user.uid);
        } else {
          updated.set(user.uid, existing);
        }
      }
      return updated;
    });
  }, []);

  const handleUserLeft = useCallback((user) => {
    setRemoteUsers((prev) => {
      const updated = new Map(prev);
      updated.delete(user.uid);
      return updated;
    });
  }, []);

  useEffect(() => {
    if (!AgoraRTCRef.current) return;
    const agoraClient = AgoraRTCRef.current.createClient({ mode: 'rtc', codec: 'vp8' });
    clientRef.current = agoraClient;
    setClient(agoraClient);
    agoraClient.on('user-published', handleUserPublished);
    agoraClient.on('user-unpublished', handleUserUnpublished);
    agoraClient.on('user-left', handleUserLeft);
    return () => {
      agoraClient.off('user-published', handleUserPublished);
      agoraClient.off('user-unpublished', handleUserUnpublished);
      agoraClient.off('user-left', handleUserLeft);
    };
  }, [AgoraRTCRef.current, handleUserPublished, handleUserUnpublished, handleUserLeft]);

  const join = useCallback(async () => {
    if (!clientRef.current || !AgoraRTCRef.current || !appId || !channel) {
      setError('SDK not loaded or missing appId/channel');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await clientRef.current.join(
        appId.trim(),
        channel.trim(),
        token || null,
        uid || null
      );
      const [audioTrack, videoTrack] = await Promise.all([
        AgoraRTCRef.current.createMicrophoneAudioTrack(),
        AgoraRTCRef.current.createCameraVideoTrack(),
      ]);
      setLocalTracks({ audioTrack, videoTrack, screenTrack: null });
      await clientRef.current.publish([audioTrack, videoTrack]);
      setIsJoined(true);
    } catch (err) {
      console.error('Join error:', err);
      setError(err?.message || 'Failed to join call');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [appId, channel, token, uid]);

  const leave = useCallback(async () => {
    if (!clientRef.current) return;
    try {
      const tracks = { ...localTracks };
      if (tracks.audioTrack) {
        tracks.audioTrack.stop();
        tracks.audioTrack.close();
      }
      if (tracks.videoTrack) {
        tracks.videoTrack.stop();
        tracks.videoTrack.close();
      }
      if (tracks.screenTrack) {
        tracks.screenTrack.stop();
        tracks.screenTrack.close();
      }
      await clientRef.current.leave();
      setLocalTracks({ audioTrack: null, videoTrack: null, screenTrack: null });
      setRemoteUsers(new Map());
      setIsJoined(false);
      setIsScreenSharing(false);
    } catch (err) {
      console.error('Leave error:', err);
    }
  }, [localTracks]);

  const toggleAudio = useCallback(async () => {
    if (!localTracks.audioTrack) return;
    const newState = !isAudioEnabled;
    await localTracks.audioTrack.setEnabled(newState);
    setIsAudioEnabled(newState);
  }, [localTracks.audioTrack, isAudioEnabled]);

  const toggleVideo = useCallback(async () => {
    if (!localTracks.videoTrack) return;
    const newState = !isVideoEnabled;
    await localTracks.videoTrack.setEnabled(newState);
    setIsVideoEnabled(newState);
  }, [localTracks.videoTrack, isVideoEnabled]);

  const toggleScreenShare = useCallback(async () => {
    if (!clientRef.current || !AgoraRTCRef.current) return;
    try {
      if (isScreenSharing) {
        if (localTracks.screenTrack) {
          await clientRef.current.unpublish([localTracks.screenTrack]);
          localTracks.screenTrack.stop();
          localTracks.screenTrack.close();
        }
        if (localTracks.videoTrack) {
          await clientRef.current.publish([localTracks.videoTrack]);
        }
        setLocalTracks((prev) => ({ ...prev, screenTrack: null }));
        setIsScreenSharing(false);
      } else {
        const screenTrack = await AgoraRTCRef.current.createScreenVideoTrack(
          { encoderConfig: '1080p_1' },
          'auto'
        );
        const track = Array.isArray(screenTrack) ? screenTrack[0] : screenTrack;
        if (localTracks.videoTrack) {
          await clientRef.current.unpublish([localTracks.videoTrack]);
        }
        await clientRef.current.publish([track]);
        setLocalTracks((prev) => ({ ...prev, screenTrack: track }));
        setIsScreenSharing(true);
        track.on('track-ended', () => toggleScreenShare());
      }
    } catch (err) {
      console.error('Screen share error:', err);
      setError(err?.message || 'Failed to share screen');
    }
  }, [isScreenSharing, localTracks]);

  return {
    client,
    localTracks,
    remoteUsers: Array.from(remoteUsers.values()),
    isJoined,
    isAudioEnabled,
    isVideoEnabled,
    isScreenSharing,
    isLoading,
    error,
    join,
    leave,
    toggleAudio,
    toggleVideo,
    toggleScreenShare,
  };
};
