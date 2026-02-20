# Agora Interactive Live Streaming – Web Quickstart

Reference: [Agora Web SDK Quickstart](https://docs.agora.io/en/interactive-live-streaming/get-started/get-started-sdk?platform=web)

This page is a step-by-step guide for building a basic Interactive Live Streaming app with the Agora Video SDK.

## Understand the tech

1. **Initialize the Agora Engine** – Create and initialize an Agora Engine instance before other APIs.
2. **Join a channel** – Create/join a channel as **host** (publish + subscribe) or **audience** (subscribe only).
3. **Send and receive audio/video** – Hosts publish; audience subscribes to host streams.

## Prerequisites

- Supported browser (Chrome recommended)
- Node.js and npm
- Camera and microphone
- Valid [Agora account and project](https://docs.agora.io/en/interactive-live-streaming/get-started/manage-agora-account)

## Install the SDK

```bash
npm install agora-rtc-sdk-ng
```

## Core implementation

### 1. Import and create client

```js
import AgoraRTC from "agora-rtc-sdk-ng";

let client = AgoraRTC.createClient({ mode: "live", codec: "vp8", role: "host" });
```

For Interactive Live Streaming use `mode: "live"`. Set up **event listeners before joining** the channel.

### 2. Event listeners (before join)

```javascript
function setupEventListeners() {
    client.on("user-published", async (user, mediaType) => {
        await client.subscribe(user, mediaType);
        if (mediaType === "video") displayRemoteVideo(user);
        if (mediaType === "audio") user.audioTrack.play();
    });
    client.on("user-unpublished", (user) => {
        const el = document.getElementById(user.uid);
        el && el.remove();
    });
}
```

### 3. Join as host

```js
async function joinAsHost() {
    await client.join(appId, channel, token, uid);
    client.setClientRole("host");
    localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
    localVideoTrack = await AgoraRTC.createCameraVideoTrack();
    await client.publish([localAudioTrack, localVideoTrack]);
    localVideoTrack.play(localPlayerContainer);
}
```

### 4. Join as audience (ultra-low latency)

```js
async function joinAsAudience() {
    await client.join(appId, channel, token, uid);
    client.setClientRole("audience", { level: 2 });
}
```

### 5. Leave and cleanup

```javascript
async function leaveChannel() {
    if (localAudioTrack) { localAudioTrack.close(); localAudioTrack = null; }
    if (localVideoTrack) { localVideoTrack.close(); localVideoTrack = null; }
    await client.leave();
}
```

## Channel modes

- **`rtc`** – Communication (everyone can publish/subscribe).
- **`live`** – Live broadcast: **host** (publish + subscribe) and **audience** (subscribe only). Set via `setClientRole("host")` or `setClientRole("audience", { level: 2 })`.

## Video codecs

In `createClient`, `codec` can be:

- `vp8` (VP8)
- `h264` (H.264)
- `vp9` (VP9)

Only the host’s send codec is set; audience decodes based on device/browser support.

## Production notes

- Use **HTTPS** in production (and `http://localhost` for local testing).
- Get tokens from your own [token server](https://docs.agora.io/en/interactive-live-streaming/token-authentication/deploy-token-server); see [token authentication](https://docs.agora.io/en/interactive-live-streaming/get-started/token-authentication/authentication-workflow).

## KLIQ365 usage

The app implements this flow in `src/components/live/LiveStreamRoom.jsx`:

- Token is fetched from `/api/agora/token` (channel, uid, role).
- Listeners are registered on mount (before join); `inChannelRef` guards updates.
- Audience uses `setClientRole("audience", { level: 2 })`.
- Host creates mic/camera tracks, publishes, and plays local video in a ref.

## See also

- [Agora Web API Reference](https://api-ref.agora.io/en/video-sdk/web/4.x/)
- [Error codes](https://docs.agora.io/en/interactive-live-streaming/troubleshooting/error-codes)
- [GitHub sample](https://github.com/AgoraIO/API-Examples-Web)
