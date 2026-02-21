# KLIQ365 Production Build Guide

Complete guide to building production-ready apps for Google Play Store and Apple App Store.

## Prerequisites

Before starting, ensure you have:

- ✅ Node.js 18+ installed
- ✅ Android Studio installed (for Android)
- ✅ Xcode installed (for iOS, macOS only)
- ✅ Google Play Developer account ($25)
- ✅ Apple Developer account ($99/year)
- ✅ All dependencies installed: `npm install`

## Step 1: Generate App Assets

### Generate App Icons

```bash
npm run generate:icons
```

This creates all required icon sizes for:
- Android (mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi)
- iOS (20px to 1024px)

**Output locations:**
- Android: `android/app/src/main/res/mipmap-*/`
- iOS: `ios/App/App/Assets.xcassets/AppIcon.appiconset/`

### Generate Splash Screens

```bash
npm run generate:splash
```

This creates splash screens for all device sizes.

**Output locations:**
- Android: `android/app/src/main/res/drawable-*/splash.png`
- iOS: `ios/App/App/Assets.xcassets/Splash.imageset/`

## Step 2: Build Production Web App

```bash
npm run build
```

This creates an optimized production build in the `dist/` folder.

**Verify build:**
- Check `dist/` folder exists
- Test locally: `npm run preview`
- Ensure all assets load correctly

## Step 3: Sync to Native Projects

```bash
npm run cap:sync
```

This copies your `dist/` files to Android and iOS projects.

**What it does:**
- Copies web assets to native projects
- Updates native project configurations
- Ensures Capacitor plugins are linked

## Step 4: Configure Android for Release

### 4.1 Create Release Keystore

```bash
keytool -genkey -v -keystore kliq365-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias kliq365
```

**Important:** Save the passwords securely!

### 4.2 Create key.properties

Create `android/key.properties`:

```properties
storePassword=YOUR_STORE_PASSWORD
keyPassword=YOUR_KEY_PASSWORD
keyAlias=kliq365
storeFile=../kliq365-release-key.jks
```

**⚠️ Add to .gitignore!**

### 4.3 Update build.gradle

Update `android/app/build.gradle`:

```gradle
def keystorePropertiesFile = rootProject.file("key.properties")
def keystoreProperties = new Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

android {
    signingConfigs {
        release {
            if (keystorePropertiesFile.exists()) {
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
            }
        }
    }
    
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

### 4.4 Update AndroidManifest.xml

Ensure `android/app/src/main/AndroidManifest.xml` has:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    
    <application
        android:label="KLIQ365"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:usesCleartextTraffic="false">
        <!-- ... -->
    </application>
</manifest>
```

### 4.5 Build Release AAB

```bash
cd android
./gradlew clean
./gradlew bundleRelease
```

**Output:** `android/app/build/outputs/bundle/release/app-release.aab`

## Step 5: Configure iOS for Release

### 5.1 Open Xcode

```bash
npm run cap:open:ios
```

### 5.2 Configure Signing

1. Select project → Signing & Capabilities
2. Select your Team (Apple Developer account)
3. Enable capabilities:
   - Push Notifications
   - Camera
   - Location Services
   - Background Modes

### 5.3 Update Info.plist

Ensure `ios/App/App/Info.plist` has:

```xml
<key>NSCameraUsageDescription</key>
<string>KLIQ365 needs access to your camera to take photos and videos.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>KLIQ365 needs access to your photos to share images.</string>
<key>NSMicrophoneUsageDescription</key>
<string>KLIQ365 needs access to your microphone for video and voice features.</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>KLIQ365 needs access to your location to show nearby content.</string>
```

### 5.4 Build Archive

1. In Xcode: Product → Archive
2. Wait for build to complete
3. Click "Distribute App"
4. Choose "App Store Connect"
5. Follow upload wizard

## Step 6: Test Production Builds

### Android Testing

1. Install AAB on device:
   ```bash
   # Convert AAB to APK for testing (optional)
   bundletool build-apks --bundle=app-release.aab --output=app.apks
   bundletool install-apks --apks=app.apks
   ```

2. Test on multiple devices:
   - Different screen sizes
   - Different Android versions
   - Test all features

### iOS Testing

1. Install on device via Xcode
2. Test on multiple devices:
   - iPhone (various sizes)
   - iPad (if supported)
   - Test all features

## Step 7: Prepare Store Listings

### Google Play Store

1. **App Details:**
   - Name: KLIQ365
   - Short description: 80 chars max
   - Full description: 4000 chars max
   - See `GOOGLE_PLAY_METADATA.md`

2. **Graphics:**
   - App icon: 512x512 PNG
   - Feature graphic: 1024x500 PNG
   - Screenshots: 1080x1920 or 1920x1080

3. **Content Rating:**
   - Complete questionnaire
   - Expected: Teen (13+)

### Apple App Store

1. **App Information:**
   - Name: KLIQ365
   - Subtitle: 30 chars max
   - Description: 4000 chars max
   - See `APP_STORE_METADATA.md`

2. **Graphics:**
   - App icon: 1024x1024 PNG
   - Screenshots: Multiple sizes required

3. **Age Rating:**
   - Complete questionnaire
   - Expected: 12+ or 17+

## Step 8: Submit to Stores

### Google Play Store

1. Go to [Google Play Console](https://play.google.com/console)
2. Create new app
3. Upload AAB file
4. Complete store listing
5. Complete content rating
6. Submit for review

### Apple App Store

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Create new app
3. Upload archive from Xcode
4. Complete app information
5. Upload screenshots
6. Submit for review

## Quick Commands Reference

```bash
# Full preparation workflow
npm run prepare:mobile

# Individual steps
npm run generate:icons          # Generate app icons
npm run generate:splash          # Generate splash screens
npm run build                    # Build web app
npm run cap:sync                 # Sync to native projects
npm run cap:open:android         # Open Android Studio
npm run cap:open:ios             # Open Xcode

# Android builds
cd android && ./gradlew bundleRelease

# iOS builds (in Xcode)
# Product → Archive → Distribute App
```

## Troubleshooting

### Icons Not Showing

```bash
# Regenerate icons
npm run generate:icons
npm run cap:sync
```

### Build Errors

```bash
# Clean and rebuild
cd android && ./gradlew clean
npm run build
npm run cap:sync
```

### Signing Errors

- Verify `key.properties` exists
- Check passwords are correct
- Ensure keystore file path is correct

### iOS Build Fails

```bash
cd ios/App
pod install
# Then rebuild in Xcode
```

## Pre-Submission Checklist

- [ ] All icons generated and tested
- [ ] Splash screens generated and tested
- [ ] Production build tested on devices
- [ ] Privacy policy accessible at `/privacy`
- [ ] Terms of service accessible at `/terms`
- [ ] All permissions properly configured
- [ ] App version incremented
- [ ] Release notes prepared
- [ ] Store listings completed
- [ ] Screenshots prepared
- [ ] Content rating completed

## Next Steps After Submission

1. Monitor review status
2. Respond to review feedback promptly
3. Prepare for launch announcement
4. Set up analytics and crash reporting
5. Plan post-launch updates

---

**Need Help?** See `DEPLOYMENT_READINESS_CHECKLIST.md` for detailed checklist.
