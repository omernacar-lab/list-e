import { Share } from 'react-native';

// Davet linki: WhatsApp gibi uygulamalar sadece https linklerini tıklanabilir yapıyor,
// bu yüzden liste:// yerine GitHub Pages'teki docs/katil.html sayfasına gidiyor.
// O sayfa "List-e'de aç" düğmesiyle liste://?katil=KOD adresini açar.
const DAVET_SAYFASI = 'https://omernacar-lab.github.io/list-e/katil.html';

export const APP_STORE_URL = 'https://apps.apple.com/app/id6757700571';

export function davetLinki(roomCode: string): string {
  return `${DAVET_SAYFASI}?kod=${roomCode.toUpperCase()}`;
}

// liste://?katil=abc123 → "abc123". Kod değilse null.
export function davetKodunuAyikla(url: string | null): string | null {
  if (!url) return null;
  const eslesme = url.match(/[?&]katil=([A-Za-z0-9]{6})(?:[&#]|$)/);
  return eslesme ? eslesme[1].toLowerCase() : null;
}

// iOS/Android paylaş menüsünü hazır davet mesajıyla açar
export async function davetGonder(
  roomCode: string,
  mesaj: (link: string, kod: string) => string
): Promise<void> {
  try {
    await Share.share({ message: mesaj(davetLinki(roomCode), roomCode.toUpperCase()) });
  } catch (error) {
    console.log('Davet paylaşılamadı:', error);
  }
}
