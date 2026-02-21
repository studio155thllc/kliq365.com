# Quick Start: Mobile App Setup

## 🚀 Fast Track Setup

### 1. Install Dependencies

```bash
npm install
```

This installs Capacitor and all required plugins.

### 2. Build Web App

```bash
npm run build
```

### 3. Initialize Native Projects

**For Android:**
```bash
npm run cap:add:android
npm run cap:sync
npm run cap:open:android
```

**For iOS (macOS only):**
```bash
npm run cap:add:ios
npm run cap:sync
npm run cap:open:ios
```

### 4. Build & Test

**Android:**
- Open Android Studio (via `npm run cap:open:android`)
- Click "Run" button or press Shift+F10
- Select a device/emulator
- App will build and launch

**iOS:**
- Open Xcode (via `npm run cap:open:ios`)
- Select a simulator or connected device
- Click "Run" button or press Cmd+R
- App will build and launch

## 📱 After Making Code Changes

1. **Rebuild web app:**
   ```bash
   npm run build
   ```

2. **Sync to native projects:**
   ```bash
   npm run cap:sync
   ```

3. **Re-run in Android Studio/Xcode**

## 🎯 Next Steps

- **For Google Play:** See `GOOGLE_PLAY_METADATA.md` and `ANDROID_BUILD_CONFIG.md`
- **For App Store:** See `APP_STORE_METADATA.md`
- **Full Guide:** See `MOBILE_APP_SETUP.md`

## ⚠️ Important Notes

- **Android:** Requires Android Studio and Java JDK 11+
- **iOS:** Requires macOS and Xcode (cannot build on Windows/Linux)
- **Keystore:** Create signing keystore before release builds (see `ANDROID_BUILD_CONFIG.md`)
- **Permissions:** App requests camera, microphone, location, and notifications permissions

## 🔧 Troubleshooting

**"Capacitor not found":**
```bash
npm install @capacitor/cli @capacitor/core --save-dev
```

**"Sync failed":**
```bash
npm run build
npm run cap:sync
```

**"Android Studio won't open":**
- Make sure Android Studio is installed
- Try: `npx cap open android` manually

**"iOS build fails":**
- Run: `cd ios/App && pod install`
- Clean build: Product → Clean Build Folder in Xcode
