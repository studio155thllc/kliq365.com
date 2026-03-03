# KLIQ365 for iOS

Swift 5.9+, SwiftUI, iOS 15.0+. MVVM + Clean Architecture.

## Open in Xcode

Open `KLIQ365-iOS.xcodeproj` (from this directory). Build and run on simulator or device.

## Structure

- **App** — `KLIQ365App.swift` entry point
- **Core/Network** — `NetworkManager`, `Endpoint`, `WebSocketManager`
- **Core/Database** — `DatabaseManager` (JSON persistence; replace with Core Data if needed)
- **Core/Utils** — `TokenManager`, `UserManager`, `DependencyContainer`, `NotificationManager`, `AnalyticsManager`
- **Domain/Models** — `Message`, `ProfileData`; **Repositories** — `MessageRepository`
- **Presentation/Messages** — `MessagesView`, `MessagesViewModel`

## Configuration

- API base URL: `https://api.kliq365.com/v1` in `NetworkManager.swift`
- WebSocket: `wss://api.kliq365.com/ws` in `WebSocketManager.swift`
- Bundle ID: `com.kliq365.app` in the project settings

Set your development team in Signing & Capabilities to run on a device.
