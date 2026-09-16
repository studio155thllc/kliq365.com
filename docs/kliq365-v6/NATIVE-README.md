# Kliq365 native apps

Same architecture on both platforms, both talking to the same Express/Postgres
API as the web app. No cross-platform wrapper, no third-party UI dependency.

```
native/
  ios/        Swift + SwiftUI (Xcode)
  android/    Kotlin + Jetpack Compose (Android Studio)
```

## Shared layering (identical on both platforms)

| Layer | iOS (Swift) | Android (Kotlin) |
|---|---|---|
| Networking | `APIClient.swift` (URLSession, async/await) | `KliqApi.kt` (OkHttp + kotlinx.serialization) |
| Session | `AuthStore.swift` (Keychain) | `AuthStore.kt` (EncryptedSharedPreferences) |
| Realtime | `RealtimeClient.swift` (SSE + backoff) | `RealtimeClient.kt` (SSE + backoff) |
| State | `FeedViewModel` (`ObservableObject`) | `FeedViewModel` (`StateFlow`) |
| UI | SwiftUI `TabView` | Compose `NavigationBar` |

Both send `Idempotency-Key` on POSTs, both send engagement beacons to
`/api/feed/signal`, both read the ranked timeline from `/api/feed`.

## iOS

1. Xcode → New Project → App → SwiftUI → bundle id `com.kliq365.app`.
2. Drag `ios/Kliq365/Sources` into the target.
3. Add `KLIQ_API_URL` to Info.plist (e.g. `https://api.kliq365.com`).
4. Signing → your Apple Developer team → Archive → App Store Connect.

## Android

1. Android Studio → open `native/android`.
2. Set `KLIQ_API_URL` in `app/build.gradle.kts` (`buildConfigField`) per build type.
3. Signing config → release keystore → Build → Generate Signed **Bundle (AAB)** → Play Console.

## Still needed before store submission

- Apple Developer account ($99/yr) and Google Play Developer account ($25 once).
- App icons + screenshots for each device size.
- Privacy policy URL and data-safety / privacy-nutrition answers.
- Push credentials: APNs key (iOS), Firebase project (Android).
