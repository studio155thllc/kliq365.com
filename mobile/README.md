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

## Next steps

- Point `baseURL` / `BASE_URL` to your real API or mock server.
- Add auth (login screen, token refresh) and set `TokenManager` / `UserManager`.
- Replace iOS JSON persistence with Core Data and add `KLIQ365.xcdatamodeld` if desired.
- Add Firebase (or another provider) for Android push and wire `KLIQ365MessagingService`.
- Add more screens (Profile, Home, Reels) following the same MVVM + repository pattern.
