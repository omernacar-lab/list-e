import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import HomeScreen from '@/components/HomeScreen';
import ListScreen from '@/components/ListScreen';
import OnboardingScreen from '@/components/OnboardingScreen';
import { useAppColors } from '@/constants/colors';

export default function Index() {
  const { roomCode, hasSeenOnboarding, completeOnboarding } = useApp();
  const colors = useAppColors();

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
