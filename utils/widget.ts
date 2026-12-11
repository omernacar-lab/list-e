import { requireOptionalNativeModule } from 'expo';
import { auth } from '../config/firebase';
import { FrequentItem, ListItem } from '../types';

// iOS ana ekran widget'ı (targets/widget). Uygulama listeyi App Group'a yazar, widget oradan okur.
// Anahtarlar targets/widget/ListeStore.swift içindeki ListeKeys ile aynı kalmalı.
const APP_GROUP = 'group.com.liste.app';

type WidgetBridge = {
  update: (appGroup: string, values: Record<string, string>, removeKeys: string[]) => boolean;
};

// modules/liste-widget-bridge: sadece iOS build'inde var. Android, web ve Expo Go'da null döner.
const bridge = requireOptionalNativeModule<WidgetBridge>('ListeWidgetBridge');

function yaz(values: Record<string, string | null | undefined>, removeKeys: string[] = []) {
  if (!bridge) return;
  try {
    const dolu: Record<string, string> = {};
    const silinecek = [...removeKeys];
    for (const [key, value] of Object.entries(values)) {
      if (value) dolu[key] = value;
      else silinecek.push(key);
    }
    bridge.update(APP_GROUP, dolu, silinecek);
  } catch (error) {
    console.log('Widget güncellenemedi:', error);
  }
}

// Widget, uygulama kapalıyken listeyi kendi çekebilsin diye oda ve oturum bilgisini paylaş
export function widgetOdayiYaz(roomCode: string, lang: string) {
  yaz({
    roomCode,
    lang,
    firebaseApiKey: auth.app.options.apiKey,
    firebaseProjectId: auth.app.options.projectId,
    // Widget'tan eklenen ürünlerde addedBy alanı için (firestore.rules bunu şart koşuyor)
    uid: auth.currentUser?.uid,
    refreshToken: auth.currentUser?.refreshToken,
  });
}

// id ve safIsim, widget'tan "alındı" işaretlemek için gerekli
export function widgetListeyiYaz(urunler: ListItem[]) {
  yaz({
    items: JSON.stringify(urunler.map(({ id, isim, safIsim }) => ({ id, isim, safIsim: safIsim ?? isim.toLowerCase() }))),
    itemsUpdatedAt: String(Math.floor(Date.now() / 1000)),
  });
}

// Widget'taki tek dokunuşla ekleme düğmeleri
export function widgetSikBitenleriYaz(sikBitenler: FrequentItem[]) {
  yaz({ frequent: JSON.stringify(sikBitenler.map((urun) => urun.urunIsmi)) });
}

// Widget'taki "+" düğmesi uygulamayı bu adresle açar (targets/widget/ListeWidget.swift: addURL)
export function widgetEkleBaglantisiMi(url: string | null): boolean {
  return !!url && /[?&]ekle=1(&|$)/.test(url);
}

// Odadan çıkınca widget eski listeyi göstermesin, oturum bilgisi de ortak alanda kalmasın
export function widgetiTemizle() {
  yaz({}, ['roomCode', 'items', 'itemsUpdatedAt', 'frequent', 'uid', 'refreshToken', 'widgetIdToken', 'widgetIdTokenExpiry']);
}
