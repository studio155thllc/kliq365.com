#!/usr/bin/env node
/**
 * Generates all required app icon sizes for Android and iOS
 * Run: node scripts/generate-app-icons.js
 */
import sharp from 'sharp';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, mkdirSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');
const sourceIcon = join(publicDir, 'kliq365_logo.png');

// Android icon sizes (mipmap folders)
const androidIcons = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
};

// Android adaptive icons (foreground layer)
const androidAdaptive = {
  'mipmap-mdpi': { size: 108, folder: 'mipmap-mdpi' },
  'mipmap-hdpi': { size: 162, folder: 'mipmap-hdpi' },
  'mipmap-xhdpi': { size: 216, folder: 'mipmap-xhdpi' },
  'mipmap-xxhdpi': { size: 324, folder: 'mipmap-xxhdpi' },
  'mipmap-xxxhdpi': { size: 432, folder: 'mipmap-xxxhdpi' },
};

// iOS icon sizes
const iosIcons = [
  20, 29, 40, 58, 60, 76, 80, 87, 120, 152, 167, 180, 1024
];

async function generateIcons() {
  console.log('🎨 Generating app icons...\n');

  // Generate Android icons
  console.log('📱 Android Icons:');
  for (const [folder, size] of Object.entries(androidIcons)) {
    const androidDir = join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', folder);
    if (!existsSync(androidDir)) {
      mkdirSync(androidDir, { recursive: true });
    }
    const outputPath = join(androidDir, 'ic_launcher.png');
    await sharp(sourceIcon)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(outputPath);
    console.log(`  ✓ ${folder}/ic_launcher.png (${size}x${size})`);
  }

  // Generate Android adaptive icon foreground
  console.log('\n📱 Android Adaptive Icons (Foreground):');
  for (const { folder, size } of Object.values(androidAdaptive)) {
    const adaptiveDir = join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', folder);
    if (!existsSync(adaptiveDir)) {
      mkdirSync(adaptiveDir, { recursive: true });
    }
    const outputPath = join(adaptiveDir, 'ic_launcher_foreground.png');
    await sharp(sourceIcon)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(outputPath);
    console.log(`  ✓ ${folder}/ic_launcher_foreground.png (${size}x${size})`);
  }

  // Generate iOS icons
  console.log('\n🍎 iOS Icons:');
  const iosDir = join(__dirname, '..', 'ios', 'App', 'App', 'Assets.xcassets', 'AppIcon.appiconset');
  if (!existsSync(iosDir)) {
    mkdirSync(iosDir, { recursive: true });
  }

  for (const size of iosIcons) {
    const filename = `icon-${size}.png`;
    const outputPath = join(iosDir, filename);
    await sharp(sourceIcon)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(outputPath);
    console.log(`  ✓ ${filename} (${size}x${size})`);
  }

  // Generate iOS Contents.json
  const contentsJson = {
    images: [
      { size: '20x20', filename: 'icon-20.png', idiom: 'iphone', scale: '2x' },
      { size: '20x20', filename: 'icon-40.png', idiom: 'iphone', scale: '3x' },
      { size: '29x29', filename: 'icon-29.png', idiom: 'iphone', scale: '2x' },
      { size: '29x29', filename: 'icon-58.png', idiom: 'iphone', scale: '3x' },
      { size: '40x40', filename: 'icon-40.png', idiom: 'iphone', scale: '2x' },
      { size: '40x40', filename: 'icon-80.png', idiom: 'iphone', scale: '3x' },
      { size: '60x60', filename: 'icon-120.png', idiom: 'iphone', scale: '2x' },
      { size: '60x60', filename: 'icon-180.png', idiom: 'iphone', scale: '3x' },
      { size: '20x20', filename: 'icon-20.png', idiom: 'ipad', scale: '1x' },
      { size: '20x20', filename: 'icon-40.png', idiom: 'ipad', scale: '2x' },
      { size: '29x29', filename: 'icon-29.png', idiom: 'ipad', scale: '1x' },
      { size: '29x29', filename: 'icon-58.png', idiom: 'ipad', scale: '2x' },
      { size: '40x40', filename: 'icon-40.png', idiom: 'ipad', scale: '1x' },
      { size: '40x40', filename: 'icon-80.png', idiom: 'ipad', scale: '2x' },
      { size: '76x76', filename: 'icon-76.png', idiom: 'ipad', scale: '1x' },
      { size: '76x76', filename: 'icon-152.png', idiom: 'ipad', scale: '2x' },
      { size: '83.5x83.5', filename: 'icon-167.png', idiom: 'ipad', scale: '2x' },
      { size: '1024x1024', filename: 'icon-1024.png', idiom: 'ios-marketing', scale: '1x' },
    ],
    info: { version: 1, author: 'xcode' },
  };

  const fs = await import('fs/promises');
  await fs.writeFile(
    join(iosDir, 'Contents.json'),
    JSON.stringify(contentsJson, null, 2)
  );

  console.log('\n✅ All app icons generated successfully!');
  console.log('\n📝 Next steps:');
  console.log('   1. Review icons in android/app/src/main/res/ and ios/App/App/Assets.xcassets/');
  console.log('   2. Run: npm run cap:sync');
  console.log('   3. Test icons in Android Studio and Xcode');
}

generateIcons().catch((err) => {
  console.error('❌ Error generating icons:', err.message);
  process.exit(1);
});
