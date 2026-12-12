export const tr = {
  // Common
  appName: 'List-e',
  ok: 'Tamam',
  cancel: 'İptal',
  error: 'Hata',
  success: 'Başarılı',
  warning: 'Uyarı',

  // Home Screen
  homeTagline: 'Aileniz için akıllı alışveriş listesi',
  homeCreateTitle: 'Yeni Liste Başlat',
  homeCreateBtn: 'Oda Oluştur',
  homeJoinTitle: 'Mevcut Listeye Gir',
  homeCodePlaceholder: '6 Haneli Kodu Yaz',
  homeJoinBtn: 'Odaya Katıl',
  homeJoinError: 'Odaya girilemedi. İnternet bağlantını kontrol edip tekrar dene.',

  // List Screen
  listRoomLabel: 'Oda:',
  listCopyHint: '📤 Davet etmek için dokun, kopyalamak için basılı tut',
  listInputPlaceholder: 'Ne bitti?',
  listQuantityPlaceholder: 'Adet',
  listSectionTitle: 'ALINACAKLAR',
  listEmptyText: 'Liste şu an boş.',
  listFrequentTitle: 'SIK BİTENLER',
  listLogoutTitle: 'Çıkış Yap',
  listLogoutMessage: 'Odadan çıkmak istediğinizden emin misiniz?',
  listLogoutBtn: 'Çıkış',
  listCopyTitle: '✅ Kopyalandı',
  listCopyMessage: (code: string) => `Oda kodu "${code}" kopyalandı!`,
  listInviteBtn: 'Eşini veya aileni davet et',
  listInviteEmptyHint: 'List-e birlikte kullanınca işe yarıyor. Davet et, eklediğin her şeyi anında görsün.',
  listUndo: 'Geri al',
  listBoughtToast: (urun: string) => `${urun} alındı`,

  // Davet
  inviteMessage: (link: string, code: string) =>
    `List-e'de ortak alışveriş listemize katıl 🛒\n${link}\n\nUygulamada "Mevcut Listeye Gir"e bu kodu yaz: ${code}`,
  inviteSwitchTitle: 'Davet',
  inviteSwitchMessage: (code: string) => `"${code}" listesine geçilsin mi? Şu anki listeden çıkacaksın.`,
  inviteSwitchBtn: 'Geç',

  // Settings
  settingsTitle: 'Ayarlar',
  settingsClearStats: 'Tüm İstatistikleri Sil',
  settingsClearWarning: '⚠️ Bu işlem geri alınamaz. Odanın tüm ürün istatistikleri silinecektir.',
  settingsClearConfirmTitle: 'İstatistikleri Temizle',
  settingsClearConfirmMessage: (code: string) => `"${code}" odasının tüm "Sık Bitenler" istatistikleri silinecek. Emin misiniz?`,
  settingsClearBtn: 'Temizle',
  settingsClearSuccess: '✅ Başarılı',
  settingsClearSuccessMsg: 'Sık Bitenler istatistikleri temizlendi!',
  settingsClearError: '❌ Hata',
  settingsClearErrorMsg: 'İstatistikler temizlenirken bir hata oluştu.',
  settingsNeedRoom: 'Önce bir odaya giriş yapmalısınız.',
  settingsAbout: 'Hakkında',
  settingsAboutTitle: 'List-e Hakkında',
  settingsAboutMessage:
    'List-e, ailenizle birlikte kullanabileceğiniz akıllı bir alışveriş listesi uygulamasıdır.\n\n' +
    '✨ Özellikler:\n' +
    '• Davet linki veya 6 haneli kodla liste paylaşımı\n' +
    '• Gerçek zamanlı senkronizasyon\n' +
    '• Akıllı ürün önerileri\n' +
    '• Tamamen ücretsiz\n\n' +
    '© 2026 List-e',
  settingsPrivacy: 'Gizlilik Politikası',
  settingsSupport: 'Destek & İletişim',
  linkOpenError: (title: string) => `${title} açılamadı`,
  settingsLanguage: 'Dil',
  settingsLanguageDesc: 'Uygulama dilini değiştir',
  settingsFooter: 'List-e ile alışveriş artık daha kolay! 🛒',
  settingsFooterSub: 'Made with ❤️ for families',

  // Onboarding
  onboardingSkip: 'Atla',
  onboardingNext: 'Devam',
  onboardingStart: 'Haydi Başlayalım!',
  onboarding1Title: "List-e'ye Hoş Geldin!",
  onboarding1Subtitle: 'Akıllı Alışveriş Listesi',
  onboarding1Desc: 'Ailece kullanabileceğin en kolay alışveriş listesi. Ürün ekle, marketten al, bitti!',
  onboarding2Title: 'Kodu Paylaş, Birlikte Kullan',
  onboarding2Subtitle: 'Gerçek Zamanlı Senkronizasyon',
  onboarding2Desc: '6 haneli oda kodunu eşine veya ailene gönder. Aynı listeyi anlık olarak birlikte düzenleyin.',
  onboarding3Title: 'Akıllı Öneriler',
  onboarding3Subtitle: 'Sık Bitenler Önerilir',
  onboarding3Desc: 'Sık aldığın ürünler otomatik önerilir. Tek tıkla listeye ekle, zaman kazan!',

  // Tab Bar
  tabList: 'Liste',
  tabSettings: 'Ayarlar',
};
