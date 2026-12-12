import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import * as Linking from 'expo-linking';
import { useApp } from '@/context/AppContext';
import { useI18n } from '@/context/I18nContext';
import HomeScreen from '@/components/HomeScreen';
import ListScreen from '@/components/ListScreen';
import OnboardingScreen from '@/components/OnboardingScreen';
import { useAppColors } from '@/constants/colors';
import { davetKodunuAyikla } from '@/utils/davet';

// Uygulamayı açan bağlantı oturum boyunca aynı kalır; aynı davet iki kez işlenmesin
let acilisDavetiIslendi = false;

export default function Index() {
  const { roomCode, odaYuklendi, hasSeenOnboarding, completeOnboarding, odayaGir, cikisYap } = useApp();
  const { t } = useI18n();
  const colors = useAppColors();
  const [bekleyenDavet, setBekleyenDavet] = useState<string | null>(null);

  // Davet linki: liste://?katil=abc123 (docs/katil.html sayfasındaki "List-e'de aç" düğmesi)
  useEffect(() => {
    const isle = (url: string | null) => {
      const kod = davetKodunuAyikla(url);
      if (kod) setBekleyenDavet(kod);
    };
    if (!acilisDavetiIslendi) {
      acilisDavetiIslendi = true;
      Linking.getInitialURL().then(isle).catch(() => {});
    }
    const dinleyici = Linking.addEventListener('url', ({ url }) => isle(url));
    return () => dinleyici.remove();
  }, []);

  // Kayıtlı oda ve onboarding durumu yüklenince daveti uygula
  useEffect(() => {
    if (!bekleyenDavet || !odaYuklendi || hasSeenOnboarding === null) return;
    const kod = bekleyenDavet;
    setBekleyenDavet(null);
    if (kod === roomCode) return;

    const katil = async () => {
      try {
        // Davetle gelen kişi tanıtımı atlayıp doğrudan ortak listeye girsin
        if (!hasSeenOnboarding) await completeOnboarding();
        if (roomCode) await cikisYap();
        await odayaGir(kod);
      } catch (error) {
        console.error('Davetle giriş hatası:', error);
        Alert.alert(t.error, t.homeJoinError);
      }
    };

    if (roomCode) {
      Alert.alert(t.inviteSwitchTitle, t.inviteSwitchMessage(kod.toUpperCase()), [
        { text: t.cancel, style: 'cancel' },
        { text: t.inviteSwitchBtn, onPress: katil },
      ]);
    } else {
      katil();
    }
  }, [bekleyenDavet, odaYuklendi, hasSeenOnboarding, roomCode]);

  // AsyncStorage yüklenirken loading göster
  if (hasSeenOnboarding === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // İlk açılışta onboarding göster
  if (!hasSeenOnboarding) {
    return <OnboardingScreen onComplete={completeOnboarding} />;
  }

  return roomCode ? <ListScreen /> : <HomeScreen />;
}
