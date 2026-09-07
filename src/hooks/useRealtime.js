/**
 * useRealtime — subscribes to the shared KLIQ365 socket (src/lib/socket.js) and exposes
 * live events to React components. Connects once auth_token exists, disconnects on unmount
 * of the root consumer (typically called once near the app shell, e.g. in DesktopApp/MobileApp).
 *
 * Example — wire into the message inbox:
 *
 *   const { lastMessage } = useRealtime();
 *   useEffect(() => {
 *     if (lastMessage) {
 *       queryClient.invalidateQueries(['messages', lastMessage.pair_key]); // React Query
 *       // or push directly into local state / zustand store
 *     }
 *   }, [lastMessage]);
 *
 * Example — typing indicator in a DM thread:
 *
 *   const { typingUsers, sendTyping } = useRealtime();
 *   const isPeerTyping = typingUsers.has(peerUserId);
 *   <input onChange={() => sendTyping(peerUserId)} ... />
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { getSocket } from '@/lib/socket';
import { getAuthToken } from '@/lib/authToken';

export function useRealtime() {
  const [connected, setConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const [lastNotification, setLastNotification] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState(() => new Set());
  const [typingUsers, setTypingUsers] = useState(() => new Set());
  const typingTimeouts = useRef(new Map());

  useEffect(() => {
    if (!getAuthToken()) return undefined; // not logged in yet — nothing to connect

    const socket = getSocket();
    if (!socket) return undefined;

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const onNewMessage = (message) => setLastMessage(message);
    const onNewNotification = (notification) => setLastNotification(notification);

    const onPresenceOnline = ({ userId }) =>
      setOnlineUserIds((prev) => new Set(prev).add(userId));
    const onPresenceOffline = ({ userId }) =>
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });

    const onTypingStart = ({ fromUserId }) => {
      setTypingUsers((prev) => new Set(prev).add(fromUserId));
      // Auto-clear if a stop event never arrives (dropped connection, etc.)
      clearTimeout(typingTimeouts.current.get(fromUserId));
      const t = setTimeout(() => {
        setTypingUsers((prev) => {
          const next = new Set(prev);
          next.delete(fromUserId);
          return next;
        });
      }, 5000);
      typingTimeouts.current.set(fromUserId, t);
    };
    const onTypingStop = ({ fromUserId }) => {
      clearTimeout(typingTimeouts.current.get(fromUserId));
      setTypingUsers((prev) => {
        const next = new Set(prev);
        next.delete(fromUserId);
        return next;
      });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('message:new', onNewMessage);
    socket.on('notification:new', onNewNotification);
    socket.on('presence:online', onPresenceOnline);
    socket.on('presence:offline', onPresenceOffline);
    socket.on('typing:start', onTypingStart);
    socket.on('typing:stop', onTypingStop);

    if (socket.connected) setConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('message:new', onNewMessage);
      socket.off('notification:new', onNewNotification);
      socket.off('presence:online', onPresenceOnline);
      socket.off('presence:offline', onPresenceOffline);
      socket.off('typing:start', onTypingStart);
      socket.off('typing:stop', onTypingStop);
      typingTimeouts.current.forEach(clearTimeout);
      typingTimeouts.current.clear();
      // Note: we don't call socket.disconnect() here — the socket is shared app-wide.
      // Call disconnectSocket() from src/lib/socket.js explicitly on logout instead.
    };
  }, []);

  const sendTyping = useCallback((toUserId) => {
    const socket = getSocket();
    if (!socket || !toUserId) return;
    socket.emit('typing:start', { toUserId });
    clearTimeout(typingTimeouts.current.get(`self:${toUserId}`));
    const t = setTimeout(() => socket.emit('typing:stop', { toUserId }), 2000);
    typingTimeouts.current.set(`self:${toUserId}`, t);
  }, []);

  return {
    connected,
    lastMessage,
    lastNotification,
    onlineUserIds,
    typingUsers,
    sendTyping,
  };
}
