#!/usr/bin/env node
/**
 * Generates splash screens for Android and iOS
 * Run: node scripts/generate-splash-screens.js
 */
import sharp from 'sharp';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, mkdirSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');
const sourceLogo = join(publicDir, 'kliq365_logo.png');
const bgColor = '#0a0a0f'; // Dark background

// Android splash screen sizes
const androidSplash = {
  'drawable-mdpi': { width: 320, height: 480 },
  'drawable-hdpi': { width: 480, height: 800 },
  'drawable-xhdpi': { width: 720, height: 1280 },
  'drawable-xxhdpi': { width: 1080, height: 1920 },
  'drawable-xxxhdpi': { width: 1440, height: 2560 },
};

async function generateSplashScreens() {
  console.log('🎨 Generating splash screens...\n');

  // Generate Android splash screens
  console.log('📱 Android Splash Screens:');
  for (const [folder, { width, height }] of Object.entries(androidSplash)) {
    const androidDir = join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', folder);
    if (!existsSync(androidDir)) {
      mkdirSync(androidDir, { recursive: true });
    }
    
    const logoSize = Math.min(width, height) * 0.3; // Logo is 30% of screen
    
    // Create splash screen with centered logo
    await sharp({
      create: {
        width,
        height,
        channels: 4,
        background: { r: 10, g: 10, b: 15, alpha: 1 },
      },
    })
      .composite([
        {
          input: await sharp(sourceLogo)
            .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .toBuffer(),
          left: Math.floor((width - logoSize) / 2),
          top: Math.floor((height - logoSize) / 2),
        },
      ])
      .png()
      .toFile(join(androidDir, 'splash.png'));
    
    console.log(`  ✓ ${folder}/splash.png (${width}x${height})`);
  }

  // Generate iOS splash screens
  console.log('\n🍎 iOS Splash Screens:');
  const iosSplashSizes = [
    { width: 2048, height: 2732, name: 'iPad Pro 12.9' },
    { width: 1668, height: 2388, name: 'iPad Pro 11' },
    { width: 1536, height: 2048, name: 'iPad' },
    { width: 1242, height: 2688, name: 'iPhone XS Max' },
    { width: 1125, height: 2436, name: 'iPhone X' },
    { width: 828, height: 1792, name: 'iPhone XR' },
    { width: 750, height: 1334, name: 'iPhone 8' },
    { width: 640, height: 1136, name: 'iPhone SE' },
  ];

  const iosDir = join(__dirname, '..', 'ios', 'App', 'App', 'Assets.xcassets', 'Splash.imageset');
  if (!existsSync(iosDir)) {
    mkdirSync(iosDir, { recursive: true });
  }

  for (const { width, height, name } of iosSplashSizes) {
    const logoSize = Math.min(width, height) * 0.25;
    const filename = `splash-${width}x${height}.png`;
    
    await sharp({
      create: {
        width,
        height,
        channels: 4,
        background: { r: 10, g: 10, b: 15, alpha: 1 },
      },
    })
      .composite([
        {
          input: await sharp(sourceLogo)
            .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .toBuffer(),
          left: Math.floor((width - logoSize) / 2),
          top: Math.floor((height - logoSize) / 2),
        },
      ])
      .png()
      .toFile(join(iosDir, filename));
    
    console.log(`  ✓ ${filename} (${name})`);
  }

  console.log('\n✅ All splash screens generated successfully!');
  console.log('\n📝 Next steps:');
  console.log('   1. Review splash screens');
  console.log('   2. Run: npm run cap:sync');
  console.log('   3. Test splash screens in Android Studio and Xcode');
}

generateSplashScreens().catch((err) => {
  console.error('❌ Error generating splash screens:', err.message);
  process.exit(1);
});
