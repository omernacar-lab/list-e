#!/usr/bin/env python3
"""
iOS için yeşil arka planlı icon oluşturur.
Android adaptive icon'daki foreground ve background'ı birleştirir.
"""

from PIL import Image

def create_ios_icon():
    # Android icon'larını yükle
    foreground = Image.open('assets/images/android-icon-foreground.png').convert('RGBA')
    background = Image.open('assets/images/android-icon-background.png').convert('RGBA')
    
    # Background boyutunu foreground'a eşitle
    if background.size != foreground.size:
        background = background.resize(foreground.size, Image.Resampling.LANCZOS)
    
    # İki resmi birleştir (background üstüne foreground)
    ios_icon = Image.alpha_composite(background, foreground)
    
    # 1024x1024 boyutuna ölçeklendir (iOS App Store requirement)
    ios_icon = ios_icon.resize((1024, 1024), Image.Resampling.LANCZOS)
    
    # RGB'ye çevir (alpha kanalını kaldır)
    final_icon = Image.new('RGB', ios_icon.size, (46, 204, 113))  # #2ecc71 yeşil
    final_icon.paste(ios_icon, mask=ios_icon.split()[3])  # Alpha mask kullanarak yapıştır
    
    # Kaydet
    final_icon.save('assets/images/ios-icon.png', 'PNG', quality=100)
    print("✅ iOS icon oluşturuldu: assets/images/ios-icon.png")

if __name__ == '__main__':
    create_ios_icon()
