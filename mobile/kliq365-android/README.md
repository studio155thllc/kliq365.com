# KLIQ365 for Android

Kotlin 1.9+, Jetpack Compose, minSdk 26. MVVM + Clean Architecture.

## Open in Android Studio

Open the `kliq365-android` folder. Sync Gradle and run on an emulator or device.

## Structure

- **Application** — `KLIQ365Application`, `AppContainer`, `MainActivity`
- **data/network** — `ApiService`, `NetworkManager`, `WebSocketManager`, `TokenManager`, DTOs
- **data/local** — Room `AppDatabase`, `MessageDao`, `MessageEntity`
- **data/repository** — `MessageRepositoryImpl`
- **domain/repository** — `MessageRepository` interface
- **presentation/messages** — `MessagesScreen`, `MessagesViewModel`

## Configuration

- API base URL: `https://api.kliq365.com/v1/` in `NetworkManager.kt`
- WebSocket: `wss://api.kliq365.com/ws` in `WebSocketManager.kt`
- Application ID: `com.kliq365.app`

Add Firebase and `google-services.json` for push notifications when ready.
