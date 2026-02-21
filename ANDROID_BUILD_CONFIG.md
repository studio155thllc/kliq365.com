# Android Build Configuration

After running `npm run cap:add:android`, you'll need to configure signing for release builds.

## Step 1: Create Keystore

```bash
keytool -genkey -v -keystore kliq365-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias kliq365
```

**Important:** Save the passwords securely! You'll need them for signing.

## Step 2: Create key.properties

Create `android/key.properties`:

```properties
storePassword=YOUR_STORE_PASSWORD_HERE
keyPassword=YOUR_KEY_PASSWORD_HERE
keyAlias=kliq365
storeFile=../kliq365-release-key.jks
```

**⚠️ DO NOT commit this file to git!** Add it to `.gitignore`.

## Step 3: Update build.gradle

Update `android/app/build.gradle` to include signing configuration:

```gradle
// Add this at the top of the file
def keystorePropertiesFile = rootProject.file("key.properties")
def keystoreProperties = new Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

android {
    // ... existing config ...
    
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
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}
```

## Step 4: Update AndroidManifest.xml

Ensure `android/app/src/main/AndroidManifest.xml` has required permissions:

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
        android:usesCleartextTraffic="false"
        android:networkSecurityConfig="@xml/network_security_config">
        <!-- ... -->
    </application>
</manifest>
```

## Step 5: Build Release

**For APK (testing):**
```bash
cd android
./gradlew assembleRelease
```

**For AAB (Google Play):**
```bash
cd android
./gradlew bundleRelease
```

Output locations:
- APK: `android/app/build/outputs/apk/release/app-release.apk`
- AAB: `android/app/build/outputs/bundle/release/app-release.aab`

## Troubleshooting

**Gradle sync failed:**
```bash
cd android
./gradlew clean
```

**SDK not found:**
- Open Android Studio
- Tools → SDK Manager
- Install required SDK versions

**Signing errors:**
- Verify `key.properties` file exists
- Check passwords are correct
- Ensure keystore file path is correct
