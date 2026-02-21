# KLIQ365 App Store Deployment Readiness Checklist

Use this checklist to ensure your app is ready for Google Play Store and Apple App Store submission.

## ✅ Pre-Deployment Requirements

### 1. App Configuration

- [x] **App ID/Bundle Identifier**
  - Android: `com.kliq365.app`
  - iOS: `com.kliq365.app`
  - Status: ✅ Configured in `capacitor.config.ts`

- [ ] **App Version**
  - Current: `2.0.0`
  - Update in: `package.json`, `android/app/build.gradle`, `ios/App/App/Info.plist`
  - Format: `MAJOR.MINOR.PATCH` (e.g., 2.0.1)

- [ ] **App Name**
  - Display Name: `KLIQ365`
  - Max length: 30 characters (iOS), 50 characters (Android)
  - Status: ✅ Configured

- [ ] **App Icons**
  - [ ] Generate all Android icon sizes (mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi)
  - [ ] Generate iOS icons (20px to 1024px)
  - [ ] Test icons on devices
  - Run: `node scripts/generate-app-icons.js`

- [ ] **Splash Screens**
  - [ ] Generate Android splash screens
  - [ ] Generate iOS splash screens
  - [ ] Test splash screen display
  - Run: `node scripts/generate-splash-screens.js`

### 2. Permissions & Privacy

- [ ] **Android Permissions** (`android/app/src/main/AndroidManifest.xml`)
  - [ ] INTERNET
  - [ ] CAMERA
  - [ ] RECORD_AUDIO
  - [ ] ACCESS_FINE_LOCATION (optional)
  - [ ] ACCESS_COARSE_LOCATION (optional)
  - [ ] POST_NOTIFICATIONS (Android 13+)

- [ ] **iOS Permissions** (`ios/App/App/Info.plist`)
  - [ ] NSCameraUsageDescription
  - [ ] NSPhotoLibraryUsageDescription
  - [ ] NSMicrophoneUsageDescription
  - [ ] NSLocationWhenInUseUsageDescription (if using location)

- [ ] **Privacy Policy**
  - [ ] Create `/privacy` page
  - [ ] Must be accessible via HTTPS
  - [ ] Include data collection practices
  - [ ] Include third-party services (Agora, analytics, etc.)

- [ ] **Terms of Service**
  - [ ] Create `/terms` page
  - [ ] Include user agreements
  - [ ] Include content policies

- [ ] **Data Collection Disclosure**
  - [ ] List all data collected
  - [ ] Explain how data is used
  - [ ] Include data sharing practices
  - [ ] Required for App Store Connect

### 3. Build Configuration

- [ ] **Android Build Setup**
  - [ ] Create release keystore
  - [ ] Configure `android/key.properties`
  - [ ] Update `android/app/build.gradle` for signing
  - [ ] Set `minSdkVersion` (recommended: 24)
  - [ ] Set `targetSdkVersion` (latest: 34)
  - [ ] Enable ProGuard/R8 for release builds

- [ ] **iOS Build Setup**
  - [ ] Configure signing in Xcode
  - [ ] Set deployment target (recommended: iOS 13+)
  - [ ] Configure capabilities (Push Notifications, etc.)
  - [ ] Set up App Store Connect API key (optional)

- [ ] **Production Build**
  - [ ] Test release build on Android device
  - [ ] Test release build on iOS device
  - [ ] Verify all features work correctly
  - [ ] Test offline functionality
  - [ ] Test push notifications (if implemented)

### 4. App Store Assets

#### Google Play Store

- [ ] **Store Listing**
  - [ ] App name (50 chars max)
  - [ ] Short description (80 chars)
  - [ ] Full description (4000 chars)
  - [ ] App icon (512x512 PNG, no transparency)
  - [ ] Feature graphic (1024x500 PNG)
  - [ ] Screenshots (at least 2, up to 8 per device type)
    - Phone: 1080x1920 or 1920x1080
    - Tablet: 1200x1920 or 1920x1200
  - [ ] Promotional video (optional, YouTube URL)

- [ ] **Content Rating**
  - [ ] Complete questionnaire
  - [ ] Expected: Teen (13+)

- [ ] **Pricing & Distribution**
  - [ ] Set price (Free or Paid)
  - [ ] Select countries
  - [ ] Set availability

#### Apple App Store

- [ ] **App Information**
  - [ ] App name (30 chars max)
  - [ ] Subtitle (30 chars)
  - [ ] Description (4000 chars)
  - [ ] Keywords (100 chars)
  - [ ] Support URL
  - [ ] Marketing URL
  - [ ] Privacy Policy URL

- [ ] **App Icon**
  - [ ] 1024x1024 PNG (no transparency, no rounded corners)

- [ ] **Screenshots**
  - [ ] iPhone 6.7" (1290x2796) - Required
  - [ ] iPhone 6.5" (1242x2688) - Required
  - [ ] iPhone 5.5" (1242x2208) - Required
  - [ ] iPad Pro 12.9" (2048x2732) - If supporting iPad
  - [ ] At least 3 screenshots per device size

- [ ] **App Preview Videos** (Optional but recommended)
  - [ ] 15-30 seconds
  - [ ] Show key features
  - [ ] No text overlays (Apple adds them)

- [ ] **Age Rating**
  - [ ] Complete questionnaire
  - [ ] Expected: 12+ or 17+

### 5. Testing & Quality Assurance

- [ ] **Functional Testing**
  - [ ] All navigation works
  - [ ] All buttons respond correctly
  - [ ] Forms submit properly
  - [ ] Media uploads work
  - [ ] Live streaming works
  - [ ] Messaging works
  - [ ] Push notifications work

- [ ] **Performance Testing**
  - [ ] App launches quickly (< 3 seconds)
  - [ ] Smooth scrolling
  - [ ] No memory leaks
  - [ ] Battery usage acceptable
  - [ ] Network requests optimized

- [ ] **Device Testing**
  - [ ] Test on multiple Android devices (various screen sizes)
  - [ ] Test on multiple iOS devices (iPhone, iPad)
  - [ ] Test on different OS versions
  - [ ] Test in portrait and landscape (if supported)

- [ ] **Edge Cases**
  - [ ] Handle network errors gracefully
  - [ ] Handle permission denials
  - [ ] Handle empty states
  - [ ] Handle large data sets

### 6. Security & Compliance

- [ ] **Security**
  - [ ] HTTPS for all API calls
  - [ ] Secure storage for sensitive data
  - [ ] Input validation
  - [ ] XSS protection
  - [ ] CSRF protection

- [ ] **GDPR Compliance** (if serving EU users)
  - [ ] Privacy policy accessible
  - [ ] Cookie consent (if using cookies)
  - [ ] Data export functionality
  - [ ] Account deletion functionality

- [ ] **COPPA Compliance** (if targeting users under 13)
  - [ ] Age verification
  - [ ] Parental consent
  - [ ] Limited data collection

### 7. Legal & Business

- [ ] **Developer Accounts**
  - [ ] Google Play Developer account ($25 one-time)
  - [ ] Apple Developer account ($99/year)
  - [ ] Both accounts verified and active

- [ ] **Banking & Tax**
  - [ ] Set up payment profiles
  - [ ] Complete tax information
  - [ ] Set up bank accounts for payouts

- [ ] **Content Guidelines**
  - [ ] Review Google Play policies
  - [ ] Review App Store guidelines
  - [ ] Ensure content complies
  - [ ] Set up content moderation (if user-generated content)

### 8. Pre-Launch Checklist

- [ ] **Final Build**
  - [ ] Build Android AAB (not APK)
  - [ ] Build iOS Archive
  - [ ] Verify build numbers increment
  - [ ] Test final builds on devices

- [ ] **Store Listings**
  - [ ] All text proofread
  - [ ] All images optimized
  - [ ] All links working
  - [ ] Preview store listings

- [ ] **Submission**
  - [ ] Upload Android AAB to Google Play Console
  - [ ] Upload iOS Archive to App Store Connect
  - [ ] Complete all required information
  - [ ] Submit for review

- [ ] **Post-Submission**
  - [ ] Monitor review status
  - [ ] Respond to review feedback promptly
  - [ ] Prepare for launch announcement

## 🚀 Quick Start Commands

```bash
# 1. Generate app icons
node scripts/generate-app-icons.js

# 2. Generate splash screens
node scripts/generate-splash-screens.js

# 3. Build production web app
npm run build

# 4. Sync to native projects
npm run cap:sync

# 5. Open Android Studio
npm run cap:open:android

# 6. Open Xcode (macOS only)
npm run cap:open:ios

# 7. Build Android release
cd android && ./gradlew bundleRelease

# 8. Build iOS archive (in Xcode)
# Product → Archive → Distribute App
```

## 📋 Priority Order

1. **Critical (Must Have)**
   - App icons and splash screens
   - Privacy policy and terms
   - Proper permissions configuration
   - Release build testing

2. **Important (Should Have)**
   - Store listing assets
   - Content rating questionnaires
   - Security review
   - Performance optimization

3. **Nice to Have**
   - App preview videos
   - Promotional graphics
   - Localization
   - Advanced analytics

## 📞 Support Resources

- [Google Play Console Help](https://support.google.com/googleplay/android-developer)
- [App Store Connect Help](https://help.apple.com/app-store-connect/)
- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Android Developer Guide](https://developer.android.com/distribute)
- [Apple Developer Guide](https://developer.apple.com/app-store/)

## ⚠️ Common Issues

1. **App Rejected for Missing Privacy Policy**
   - Ensure `/privacy` page is accessible
   - Include all data collection practices

2. **Icons Not Displaying**
   - Verify all icon sizes generated
   - Run `npm run cap:sync` after generating icons

3. **Build Errors**
   - Clean build folders
   - Verify all dependencies installed
   - Check Capacitor version compatibility

4. **Signing Errors**
   - Verify keystore file exists
   - Check `key.properties` configuration
   - Ensure passwords are correct

---

**Last Updated:** 2026-02-20
**Status:** In Progress
**Next Review:** After completing critical items
