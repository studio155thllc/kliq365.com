# KLIQ365 Mobile App Setup Guide

This guide will help you build and publish KLIQ365 to Google Play Store and Apple App Store.

## Prerequisites

### For Android (Google Play Store)
- Node.js 18+ installed
- Android Studio installed
- Java JDK 11+ installed
- Google Play Developer account ($25 one-time fee)

### For iOS (Apple App Store)
- macOS computer (required for iOS builds)
- Xcode 14+ installed
- Apple Developer account ($99/year)
- CocoaPods installed (`sudo gem install cocoapods`)

## Installation Steps

### 1. Install Capacitor Dependencies

```bash
npm install
```

This will install all Capacitor plugins and dependencies.

### 2. Build the Web App

```bash
npm run build
```

This creates the `dist/` folder with your production build.

### 3. Initialize Capacitor (First Time Only)

#### For Android:
```bash
npm run cap:add:android
```

#### For iOS:
```bash
npm run cap:add:ios
```

### 4. Sync Web Assets to Native Projects

```bash
npm run cap:sync
```

This copies your `dist/` files to the native Android/iOS projects.

## Building for Android (Google Play Store)

### Step 1: Open Android Studio

```bash
npm run cap:open:android
```

Or manually:
```bash
npx cap open android
```

### Step 2: Configure Signing

1. Create a keystore file (if you don't have one):
   ```bash
   keytool -genkey -v -keystore kliq365-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias kliq365
   ```

2. Create `android/key.properties`:
   ```properties
   storePassword=YOUR_STORE_PASSWORD
   keyPassword=YOUR_KEY_PASSWORD
   keyAlias=kliq365
   storeFile=../kliq365-release-key.jks
   ```

3. Update `android/app/build.gradle` to use the keystore (see `ANDROID_BUILD_CONFIG.md`)

### Step 3: Build Release APK/AAB

**For APK (testing):**
```bash
npm run android:build
```

**For AAB (Google Play submission):**
```bash
npm run android:build:bundle
```

Output files:
- APK: `android/app/build/outputs/apk/release/app-release.apk`
- AAB: `android/app/build/outputs/bundle/release/app-release.aab`

### Step 4: Upload to Google Play Console

1. Go to [Google Play Console](https://play.google.com/console)
2. Create a new app
3. Fill in store listing details (see `GOOGLE_PLAY_METADATA.md`)
4. Upload the AAB file
5. Complete content rating questionnaire
6. Submit for review

## Building for iOS (Apple App Store)

### Step 1: Open Xcode

```bash
npm run cap:open:ios
```

Or manually:
```bash
npx cap open ios
```

### Step 2: Configure Signing & Capabilities

1. In Xcode, select your project → Signing & Capabilities
2. Select your Team (Apple Developer account)
3. Enable required capabilities:
   - Push Notifications
   - Camera
   - Location Services
   - Background Modes (for notifications)

### Step 3: Update App Information

1. Update `ios/App/App/Info.plist`:
   - Bundle Identifier: `com.kliq365.app`
   - Display Name: `KLIQ365`
   - Version: `2.0.0`
   - Build: `1`

2. Add app icons:
   - Place icons in `ios/App/App/Assets.xcassets/AppIcon.appiconset/`
   - Required sizes: 1024x1024, 512x512, 256x256, etc.

### Step 4: Build Archive

1. In Xcode: Product → Archive
2. Wait for build to complete
3. Click "Distribute App"
4. Choose "App Store Connect"
5. Follow the upload wizard

### Step 5: Submit to App Store Connect

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Create new app
3. Fill in app information (see `APP_STORE_METADATA.md`)
4. Upload screenshots and app previews
5. Submit for review

## Quick Commands Reference

```bash
# Build web app
npm run build

# Sync to native projects
npm run cap:sync

# Open Android Studio
npm run cap:open:android

# Open Xcode
npm run cap:open:ios

# Build Android release
npm run android:build:bundle

# Full Android workflow
npm run build:android

# Full iOS workflow
npm run build:ios
```

## App Store Assets Needed

### Google Play Store:
- App icon: 512x512 PNG (no transparency)
- Feature graphic: 1024x500 PNG
- Screenshots: At least 2, up to 8 per device type
- Short description: 80 characters max
- Full description: 4000 characters max

### Apple App Store:
- App icon: 1024x1024 PNG (no transparency)
- Screenshots: Required for each device size (iPhone, iPad)
- App preview videos: Optional but recommended
- Description: 4000 characters max
- Keywords: 100 characters max

## Troubleshooting

### Android Build Issues:
- **Gradle sync failed**: Run `cd android && ./gradlew clean`
- **Signing errors**: Verify `key.properties` file exists and passwords are correct
- **SDK not found**: Install Android SDK via Android Studio SDK Manager

### iOS Build Issues:
- **Code signing errors**: Verify Apple Developer account and certificates in Xcode
- **Pod install errors**: Run `cd ios/App && pod install`
- **Build fails**: Clean build folder: Product → Clean Build Folder in Xcode

### Capacitor Sync Issues:
- **Files not updating**: Delete `android/app/src/main/assets/public` and `ios/App/App/public`, then run `npm run cap:sync`

## Next Steps After Setup

1. Test the app thoroughly on physical devices
2. Set up push notifications (requires backend configuration)
3. Configure deep linking for sharing
4. Set up analytics (Firebase Analytics recommended)
5. Prepare marketing materials (screenshots, videos, descriptions)

## Support

For issues or questions, refer to:
- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Google Play Console Help](https://support.google.com/googleplay/android-developer)
- [App Store Connect Help](https://help.apple.com/app-store-connect/)
