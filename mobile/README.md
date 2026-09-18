# KLIQ365 Native Mobile Apps

This folder contains the **KLIQ365 Mobile App Development Framework** implemented as native projects:

- **KLIQ365-iOS** — Swift 5.9+ / SwiftUI, iOS 15.0+, MVVM + Clean Architecture
- **kliq365-android** — Kotlin 1.9+ / Jetpack Compose, API 26+, MVVM + Clean Architecture

Both apps target `https://kliq365com-production.up.railway.app/api/mobile` and share the same architecture (networking, local DB, repository, ViewModels, messaging UI).

Full API reference: **[docs/MOBILE_API.md](../docs/MOBILE_API.md)**

## Quick start

### iOS
1. Open `KLIQ365-iOS/KLIQ365-iOS.xcodeproj` in Xcode.
2. Select a simulator or device and run (⌘R).
3. Set your **Team** in Signing & Capabilities if needed.

### Android
1. Open the `kliq365-android` folder in Android Studio.
2. Sync Gradle and run on an emulator or device.

## Framework reference

Full architecture, patterns, and code samples: **[docs/KLIQ365_MOBILE_APP_FRAMEWORK.md](../docs/KLIQ365_MOBILE_APP_FRAMEWORK.md)** in the repo root.

## What’s included

| Layer        | iOS                    | Android                    |
|-------------|------------------------|----------------------------|
| Networking  | URLSession + Combine    | Retrofit + OkHttp          |
| Local store | JSON file (Core Data–ready) | Room                       |
| Repository  | MessageRepository       | MessageRepository          |
| ViewModel   | MessagesViewModel       | MessagesViewModel          |
| UI          | SwiftUI MessagesView    | Compose MessagesScreen     |
| Realtime    | WebSocketManager        | WebSocketManager           |
| Push        | NotificationManager    | (Add Firebase FCM)         |
| Analytics   | AnalyticsManager        | AnalyticsManager           |

## Ready vs not yet built

| Area | Client layer | UI / packages |
|------|----------------|---------------|
| **Auth** (login, refresh, logout) | `ApiService`, `TokenManager`, DTOs | No Login/Register screens yet |
| **Feed / posts** | `GET/POST posts` wired | No Home/Feed screen yet |
| **Like / comment** | Use `POST posts/{id}/like`, `POST posts/{id}/comments` (base URL already `/api/mobile/`) | Not wired in ApiService yet |
| **Messages inbox** | `MessagesScreen` + repository | Thread detail + compose not built |
| **Socket.IO realtime** | `WebSocketManager` stub (wrong URL/protocol) | Add `socket_io_client` (Android) / `socket.io-client-swift` (iOS); JWT in handshake |
| **Agora calls** | `/calls/token` on backend | Add `agora_rtc_engine` + mic/camera permissions |
| **Push** | `/device/register` on backend | Add `firebase_messaging` (Android), APNs + `NotificationManager` (iOS) |
| **Analytics** | `AnalyticsManager` stubs | Wire to `/analytics/track` + `/analytics/crash` |

Browser previews calling Railway need CORS (native apps do not). Preview origins (`*.vercel.app`) and mobile headers are allowed on the API — see `docs/MOBILE_API.md`.

## Next steps

- Build Login/Register screens; persist tokens from `auth/login` + `auth/refresh`.
- Replace raw WebSocket stubs with **Socket.IO** client pointed at Railway + `/socket.io/`.
- Add Agora + Firebase packages and platform permission entries (see framework doc).
- Add Home/Feed, Profile, and thread detail screens following the existing MVVM pattern.
