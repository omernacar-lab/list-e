import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, addDoc, onSnapshot, deleteDoc, doc, query, orderBy, limit, setDoc, where, getDocs, increment } from "firebase/firestore";
import { db, ensureSignedIn } from '../config/firebase';
import { ListItem, FrequentItem } from '../types';
import { registerForPushNotificationsAsync, savePushToken, setupNotificationListeners } from '../utils/notifications';
import { widgetListeyiYaz, widgetOdayiYaz, widgetSikBitenleriYaz, widgetiTemizle } from '../utils/widget';
import { useI18n } from './I18nContext';
import * as StoreReview from 'expo-store-review';

// HomeScreen 6 karakterlik kod üretir, girişte küçük harfe çevrilir.
// firestore.rules'taki validRoom() ile aynı kalmalı.
export const ROOM_CODE_REGEX = /^[a-z0-9]{6}$/;

// Ürün ismi doküman ID'si olarak kullanılıyor; "/" gibi karakterler yolu bozmasın
const istatistikID = (safIsim: string) => encodeURIComponent(safIsim);

// Dokunulan ürün bu süre boyunca çizili kalır ve "Geri al" ile kurtarılabilir
const GERI_AL_SURESI_MS = 4000;

interface AppContextType {
  roomCode: string;
  // Kayıtlı oda kodu AsyncStorage'dan okunana kadar false (davet linki bunu bekler)
  odaYuklendi: boolean;
  liste: ListItem[];
  sikBitenler: FrequentItem[];
  input: string;
  setInput: (text: string) => void;
  miktar: string;
  setMiktar: (text: string) => void;
  cizilenler: string[];
  hasSeenOnboarding: boolean | null;
  completeOnboarding: () => Promise<void>;
  odayaGir: (code: string) => Promise<void>;
  cikisYap: () => Promise<void>;
  ekle: (item: string, adet?: string) => Promise<boolean>;
  satinAlindi: (urun: ListItem) => void;
  // En son alındı işaretlenen ve hâlâ geri alınabilen ürün
  sonAlinan: ListItem | null;
  geriAl: (id: string) => void;
  clearRoomStats: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language } = useI18n();
  const [roomCode, setRoomCodeState] = useState('');
  const [odaYuklendi, setOdaYuklendi] = useState(false);
  const [uid, setUid] = useState('');
  // Üyelik dokümanı yazılmadan dinleyiciler başlarsa kurallar reddeder
  const [uyeHazir, setUyeHazir] = useState(false);
  const [input, setInput] = useState('');
  const [miktar, setMiktar] = useState('');
  const [liste, setListe] = useState<ListItem[]>([]);
  const [sikBitenler, setSikBitenler] = useState<FrequentItem[]>([]);
  const [cizilenler, setCizilenler] = useState<string[]>([]);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);
  const roomCodeRef = useRef('');
  // Çift dokunmada aynı ürün iki kez silinip sayılmasın
  const islenenler = useRef(new Set<string>());
  // Geri alma süresi dolunca silinecek ürünler: id → zamanlayıcı ve silme işlemi
  const bekleyenler = useRef(new Map<string, { zamanlayici: ReturnType<typeof setTimeout>; tamamla: () => void }>());
  const [sonAlinan, setSonAlinan] = useState<ListItem | null>(null);

  // Load room code and onboarding state from AsyncStorage on mount
  useEffect(() => {
    loadRoomCode();
    loadOnboardingState();
    trackActiveDay();
    // Bildirim listener'larını kur
    const cleanup = setupNotificationListeners();
    return cleanup;
  }, []);

  const odayiAyarla = (code: string) => {
    roomCodeRef.current = code;
    setRoomCodeState(code);
  };

  const loadOnboardingState = async () => {
    try {
      const seen = await AsyncStorage.getItem('list-e-onboarding-seen');
      setHasSeenOnboarding(seen === 'true');
    } catch (error) {
      console.error('Error loading onboarding state:', error);
      setHasSeenOnboarding(true); // Hata olursa onboarding'i atla
    }
  };

  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem('list-e-onboarding-seen', 'true');
      setHasSeenOnboarding(true);
    } catch (error) {
      console.error('Error saving onboarding state:', error);
      setHasSeenOnboarding(true);
    }
  };

  const trackActiveDay = async () => {
    try {
      const today = new Date().toDateString();
      const lastDate = await AsyncStorage.getItem('list-e-last-active-date');

      if (lastDate !== today) {
        const currentDays = await AsyncStorage.getItem('list-e-active-days');
        const newDaysCount = (currentDays ? parseInt(currentDays, 10) : 0) + 1;

        await AsyncStorage.setItem('list-e-last-active-date', today);
        await AsyncStorage.setItem('list-e-active-days', newDaysCount.toString());
      }
    } catch (error) {
      console.error('Error tracking active day:', error);
    }
  };

  // Sayaçlar state yerine doğrudan AsyncStorage'dan okunuyor; setTimeout içinden
  // çağrıldığında eski render'ın değerleriyle çalışıp sayım kaybetmesin
  const incrementCompletedItems = async () => {
    try {
      const saved = await AsyncStorage.getItem('list-e-completed-items');
      const newCount = (saved ? parseInt(saved, 10) : 0) + 1;
      await AsyncStorage.setItem('list-e-completed-items', newCount.toString());
      await checkAndShowReviewPrompt(newCount);
    } catch (error) {
      console.error('Error incrementing completed items:', error);
    }
  };

  const checkAndShowReviewPrompt = async (completed: number) => {
    const [asked, days] = await Promise.all([
      AsyncStorage.getItem('list-e-asked-review'),
      AsyncStorage.getItem('list-e-active-days'),
    ]);

    // Zaten sorulduysa bir daha sorma
    if (asked === 'true') return;

    // 15 ürün tamamlandı VEYA 5 gün aktif kullanım
    const activeDays = days ? parseInt(days, 10) : 0;
    const shouldAsk = completed >= 15 || activeDays >= 5;

    if (shouldAsk) {
      try {
        const isAvailable = await StoreReview.isAvailableAsync();
        if (isAvailable) {
          await StoreReview.requestReview();
          await AsyncStorage.setItem('list-e-asked-review', 'true');
          console.log('✅ Store review prompt gösterildi');
        }
      } catch (error) {
        console.error('Store review error:', error);
      }
    }
  };

  // Odaya üye olarak kaydol (tekrar çağrılması zararsız). Kurallar okuma/yazma için bu dokümanı arar.
  const uyeOl = async (code: string) => {
    const userId = await ensureSignedIn();
    await setDoc(doc(db, 'rooms', code, 'members', userId), {
      platform: Platform.OS,
      updatedAt: new Date(),
    }, { merge: true });
    return userId;
  };

  // Push token al ve üyelik dokümanına kaydet (optional - hata olursa devam et)
  const bildirimleriKur = async (code: string, userId: string) => {
    try {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        await savePushToken(code, userId, token);
        console.log('✅ Bildirimler aktif');
      } else {
        console.log('⚠️ Bildirimler devre dışı');
      }
    } catch (error) {
      console.log('Bildirim kurulumu atlandı:', error);
    }
  };

  const loadRoomCode = async () => {
    try {
      const savedCode = await AsyncStorage.getItem('list-e-code');
      if (!savedCode) {
        setOdaYuklendi(true);
        return;
      }

      // Eski sürümlerde kurala uymayan bir kod kaydedilmiş olabilir; ana ekrana dön
      if (!ROOM_CODE_REGEX.test(savedCode)) {
        await AsyncStorage.removeItem('list-e-code');
        setOdaYuklendi(true);
        return;
      }

      odayiAyarla(savedCode);
      setOdaYuklendi(true);
      const userId = await uyeOl(savedCode);
      // Bu arada odadan çıkıldıysa dinleyicileri başlatma
      if (roomCodeRef.current === savedCode) {
        setUid(userId);
        setUyeHazir(true);
        bildirimleriKur(savedCode, userId);
      }
    } catch (error) {
      console.error('Error loading room code:', error);
      setOdaYuklendi(true);
    }
  };

  // Listen to liste changes
  useEffect(() => {
    if (!roomCode || !uyeHazir) return;
    const q = query(collection(db, 'rooms', roomCode, 'items'), orderBy('tarih'));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const urunler = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ListItem));
        setListe(urunler);
        // State yerine burada yazılıyor: açılışta liste henüz gelmeden widget boşalmasın
        widgetListeyiYaz(urunler);
      },
      (error) => console.error('Liste dinleme hatası:', error)
    );
    return () => unsub();
  }, [roomCode, uyeHazir]);

  // Listen to frequent items
  useEffect(() => {
    if (!roomCode || !uyeHazir) return;
    const q = query(
      collection(db, 'rooms', roomCode, 'stats'),
      where('puan', '>=', 4), // En az 4 kez satın alınmış ürünler
      orderBy('puan', 'desc'),
      limit(5)
    );
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const sikBitenler = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FrequentItem));
        setSikBitenler(sikBitenler);
        widgetSikBitenleriYaz(sikBitenler);
      },
      (error) => console.error('Sık bitenler dinleme hatası:', error)
    );
    return () => unsub();
  }, [roomCode, uyeHazir]);

  // iOS widget'ı oda, dil ve oturum bilgisini buradan alır
  useEffect(() => {
    if (!roomCode || !uyeHazir) return;
    widgetOdayiYaz(roomCode, language);
  }, [roomCode, uyeHazir, language]);

  // Bildirimler üyenin seçtiği dilde gönderiliyor (functions/index.js)
  useEffect(() => {
    if (!roomCode || !uyeHazir || !uid) return;
    setDoc(doc(db, 'rooms', roomCode, 'members', uid), { lang: language }, { merge: true })
      .catch((error) => console.error('Dil kaydetme hatası:', error));
  }, [language, roomCode, uyeHazir, uid]);

  const odayaGir = async (code: string) => {
    const temizKod = code.toLowerCase().trim();
    if (!ROOM_CODE_REGEX.test(temizKod)) {
      throw new Error('Geçersiz oda kodu');
    }

    const userId = await uyeOl(temizKod);
    await AsyncStorage.setItem('list-e-code', temizKod);
    setUid(userId);
    odayiAyarla(temizKod);
    setUyeHazir(true);
    bildirimleriKur(temizKod, userId);
  };

  const cikisYap = async () => {
    // Geri alma süresi dolmamış ürünler eski odada işlenip bitsin
    bekleyenleriTamamla();
    const eskiKod = roomCode;
    odayiAyarla('');
    setUyeHazir(false);
    setListe([]);
    setSikBitenler([]);
    widgetiTemizle();
    await AsyncStorage.removeItem('list-e-code');

    // Üyelik silinince bu cihaz artık odanın bildirimlerini almaz
    if (eskiKod && uid) {
      try {
        await deleteDoc(doc(db, 'rooms', eskiKod, 'members', uid));
      } catch (error) {
        console.error('Üyelik silme hatası:', error);
      }
    }
  };

  const ekle = async (item: string, adet: string = ''): Promise<boolean> => {
    if (item.trim() === '' || !roomCode || !uid) return false;

    const urunIsmi = item.toLowerCase().trim();
    const urunIsmiBuyukBasHarf = urunIsmi.charAt(0).toUpperCase() + urunIsmi.slice(1);
    const tamMetin = adet.trim() ? `${urunIsmiBuyukBasHarf} (${adet.trim()})` : urunIsmiBuyukBasHarf;

    try {
      await addDoc(collection(db, 'rooms', roomCode, 'items'), {
        isim: tamMetin,
        safIsim: urunIsmi,
        tarih: new Date(),
        addedBy: uid,
      });
      return true;
    } catch (error) {
      console.error('Ürün ekleme hatası:', error);
      return false;
    }
  };

  // Süresi dolan (veya uygulama arka plana geçince hemen) ürünü listeden sil ve sayacı artır
  const satinAlmayiKaydet = async (urun: ListItem, code: string) => {
    try {
      await deleteDoc(doc(db, 'rooms', code, 'items', urun.id));

      // increment() atomik: iki kişi aynı anda alsa da sayaç kaybolmaz
      await setDoc(
        doc(db, 'rooms', code, 'stats', istatistikID(urun.safIsim)),
        { puan: increment(1), urunIsmi: urun.safIsim },
        { merge: true }
      );

      // Track completed item for review prompt
      await incrementCompletedItems();
    } catch (error) {
      console.error('Satın alma kaydı hatası:', error);
    } finally {
      setCizilenler(prev => prev.filter(id => id !== urun.id));
      islenenler.current.delete(urun.id);
    }
  };

  const satinAlindi = (urun: ListItem) => {
    if (islenenler.current.has(urun.id)) return;
    islenenler.current.add(urun.id);

    // Mark as striked
    setCizilenler(prev => [...prev, urun.id]);
    setSonAlinan(urun);
    const code = roomCode;

    let tamamlandi = false;
    const tamamla = () => {
      if (tamamlandi) return;
      tamamlandi = true;
      clearTimeout(zamanlayici);
      bekleyenler.current.delete(urun.id);
      setSonAlinan(prev => (prev?.id === urun.id ? null : prev));
      satinAlmayiKaydet(urun, code);
    };
    const zamanlayici = setTimeout(tamamla, GERI_AL_SURESI_MS);
    bekleyenler.current.set(urun.id, { zamanlayici, tamamla });
  };

  const geriAl = (id: string) => {
    const bekleyen = bekleyenler.current.get(id);
    if (!bekleyen) return;
    clearTimeout(bekleyen.zamanlayici);
    bekleyenler.current.delete(id);
    islenenler.current.delete(id);
    setCizilenler(prev => prev.filter(cizili => cizili !== id));
    setSonAlinan(prev => (prev?.id === id ? null : prev));
  };

  // Uygulama kapatılırsa zamanlayıcı hiç çalışmayabilir; bekleyenleri hemen işle
  const bekleyenleriTamamla = () => {
    Array.from(bekleyenler.current.values()).forEach(({ tamamla }) => tamamla());
  };

  useEffect(() => {
    const abonelik = AppState.addEventListener('change', (durum) => {
      if (durum !== 'active') bekleyenleriTamamla();
    });
    return () => abonelik.remove();
  }, []);

  const clearRoomStats = async () => {
    if (!roomCode) return;

    try {
      const statsSnapshot = await getDocs(collection(db, 'rooms', roomCode, 'stats'));

      const deletePromises = statsSnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);

      console.log(`${statsSnapshot.size} istatistik kaydı silindi`);
    } catch (error) {
      console.error('İstatistik temizleme hatası:', error);
      throw error;
    }
  };

  return (
    <AppContext.Provider
      value={{
        roomCode,
        odaYuklendi,
        liste,
        sikBitenler,
        input,
        setInput,
        miktar,
        setMiktar,
        cizilenler,
        hasSeenOnboarding,
        completeOnboarding,
        odayaGir,
        cikisYap,
        ekle,
        satinAlindi,
        sonAlinan,
        geriAl,
        clearRoomStats,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
