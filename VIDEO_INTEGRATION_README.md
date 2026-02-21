# KLIQ365 Video Integration

This document describes the video integration from `kliq365-video-integration.zip` and how to use it.

## What Was Integrated

### New Files
- **`src/lib/supabase/client.js`** – Supabase client (optional, for call/stream metadata)
- **`src/lib/video/utils.js`** – `createVideoCall`, `createLiveStream`, `getActiveLiveStreams`, etc.
- **`src/hooks/useAgoraRTC.js`** – Agora RTC hook with join, leave, toggle audio/video, screen share
- **`supabase-video-schema.sql`** – Database schema for video calls and live streams
- **`.env.example`** – Environment variable template

### Updated Files
- **`src/components/video/VideoCallRoom.jsx`** – Uses `VITE_AGORA_APP_ID` when no token API is available

## Setup

### 1. Environment Variables

Copy `.env.example` to `.env.local` and add:

```env
VITE_AGORA_APP_ID=521bfb4aaaf94b808c45f6e5a6406cc4
```

Optional (for Supabase features):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2. Supabase (Optional)

If you want call history, live stream metadata, and real-time notifications:

1. Create a project at [Supabase](https://supabase.com)
2. Open SQL Editor
3. Run the contents of `supabase-video-schema.sql`
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env.local`

### 3. Test Video Calls

With `VITE_AGORA_APP_ID` set, you can:

- Go to `/call/your-channel-name` (e.g. `/call/test-123`)
- Click **Join call**
- Share the URL so others can join the same channel

## Usage

### Start a Video Call Programmatically

```jsx
import { createVideoCall } from '@/lib/video/utils';
import { useNavigate } from 'react-router-dom';

const startCall = async () => {
  const call = await createVideoCall({
    callType: 'one_on_one',
    initiatedBy: user.id,
    participants: [otherUserId],
  });
  // Channel name is in call.channel_name
  navigate(`/call/${call.channel_name}`);
};
```

### Start a Live Stream

```jsx
import { createLiveStream } from '@/lib/video/utils';

const goLive = async () => {
  const { stream } = await createLiveStream({
    streamerId: user.id,
    title: 'My Live Stream',
    description: 'Join me!',
    visibility: 'public',
  });
  navigate(`/call/${stream.channel_name}`);
};
```

### Use the useAgoraRTC Hook

```jsx
import { useAgoraRTC } from '@/hooks/useAgoraRTC';

const appId = import.meta.env.VITE_AGORA_APP_ID;

const {
  localTracks,
  remoteUsers,
  isJoined,
  join,
  leave,
  toggleAudio,
  toggleVideo,
  toggleScreenShare,
} = useAgoraRTC({
  appId,
  channel: 'my-channel-name',
  token: null, // or fetch from your API
  uid: null,
});

// Call join() when ready
// Render local and remote video from localTracks and remoteUsers
```

## Components from Zip (Reference)

The zip included React components in `components/video/`:
- `VideoCall.tsx` – Full video call UI (uses Supabase)
- `VideoGrid.tsx` – Video layout grid
- `VideoControls.tsx` – Mic/camera/screen controls
- `LiveStream.tsx` – Live streaming UI
- `IncomingCallModal.tsx` – Incoming call UI
- `SupportComponents.tsx` – Chat, reactions, stats

These are **TypeScript** and **Supabase-dependent**. The current integration provides:

- `useAgoraRTC` hook for video logic
- `createVideoCall` / `createLiveStream` utils
- `VideoCallRoom.jsx` for the main call UI
- Supabase schema and client for when you add a database

You can port those components later or build your own UI around `useAgoraRTC`.

## Production: Token Mode

For production, use Agora tokens instead of testing mode:

1. Enable **Secure Mode** in the Agora Console
2. Implement a token API (Node.js, Vercel Function, etc.) that returns tokens
3. Point `VideoCallRoom` at this API or pass tokens into `useAgoraRTC`

---

**Summary:** Video calls work with `VITE_AGORA_APP_ID` in testing mode. Add Supabase for call/stream metadata and use `useAgoraRTC` for custom video UIs.
