#!/usr/bin/env node
/**
 * iOS için yeşil arka planlı icon oluşturur.
 * Android adaptive icon'daki foreground ve background'ı birleştirir.
 */

const sharp = require('sharp');
const path = require('path');

async function createIosIcon() {
  try {
    const assetsPath = path.join(__dirname, '..', 'assets', 'images');
    
    // Android background ve foreground'ı yükle
    const background = await sharp(path.join(assetsPath, 'android-icon-background.png'))
      .resize(1024, 1024)
      .toBuffer();
    
    const foreground = await sharp(path.join(assetsPath, 'android-icon-foreground.png'))
      .resize(1024, 1024)
      .toBuffer();
    
    // İki resmi birleştir
    await sharp(background)
      .composite([{
        input: foreground,
        blend: 'over'
      }])
      .png({ quality: 100 })
      .toFile(path.join(assetsPath, 'ios-icon.png'));
    
    console.log('✅ iOS icon oluşturuldu: assets/images/ios-icon.png');
  } catch (error) {
    console.error('❌ Hata:', error.message);
    process.exit(1);
  }
}

createIosIcon();
