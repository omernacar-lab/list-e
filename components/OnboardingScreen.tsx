import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ShoppingCart, Users, Zap, ChevronRight, Sparkles } from 'lucide-react-native';
import { useAppColors } from '../constants/colors';
import { useI18n } from '../context/I18nContext';

const { width, height } = Dimensions.get('window');

interface OnboardingPage {
  id: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  description: string;
  color: string;
}

interface OnboardingScreenProps {
  onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const colors = useAppColors();
  const { t } = useI18n();
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const pages: OnboardingPage[] = [
    {
      id: '1',
      icon: <ShoppingCart size={80} color="#fff" strokeWidth={1.8} />,
      title: t.onboarding1Title,
      subtitle: t.onboarding1Subtitle,
      description: t.onboarding1Desc,
      color: '#2ecc71',
    },
    {
      id: '2',
      icon: <Users size={80} color="#fff" strokeWidth={1.8} />,
      title: t.onboarding2Title,
      subtitle: t.onboarding2Subtitle,
      description: t.onboarding2Desc,
      color: '#3498db',
    },
    {
      id: '3',
      icon: <Sparkles size={80} color="#fff" strokeWidth={1.8} />,
      title: t.onboarding3Title,
      subtitle: t.onboarding3Subtitle,
      description: t.onboarding3Desc,
      color: '#9b59b6',
    },
  ];

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    if (index !== currentIndex) {
      setCurrentIndex(index);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const goToNext = () => {
    if (currentIndex < pages.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onComplete();
    }
  };

  const handleSkip = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onComplete();
  };

  const isLast = currentIndex === pages.length - 1;

  const renderPage = ({ item }: { item: OnboardingPage }) => (
    <View style={[styles.page, { width }]}>
      {/* Icon Circle */}
      <View style={[styles.iconCircle, { backgroundColor: item.color }]}>
        <View style={styles.iconInner}>
          {item.icon}
        </View>
      </View>

      {/* Text Content */}
      <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
      <View style={[styles.subtitleBadge, { backgroundColor: item.color + '20' }]}>
        <Text style={[styles.subtitle, { color: item.color }]}>{item.subtitle}</Text>
      </View>
      <Text style={[styles.description, { color: colors.textLight }]}>{item.description}</Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Skip Button */}
      {!isLast && (
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
          <Text style={[styles.skipText, { color: colors.textLight }]}>{t.onboardingSkip}</Text>
        </TouchableOpacity>
      )}

      {/* Pages */}
      <FlatList
        ref={flatListRef}
        data={pages}
        renderItem={renderPage}
        keyExtractor={(item: OnboardingPage) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        bounces={false}
      />

      {/* Bottom Section */}
      <View style={styles.bottomSection}>
        {/* Dots */}
        <View style={styles.dotsContainer}>
          {pages.map((page, index) => (
            <View
              key={page.id}
              style={[
                styles.dot,
                {
                  backgroundColor: index === currentIndex ? page.color : colors.border,
                  width: index === currentIndex ? 28 : 10,
                },
              ]}
            />
          ))}
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: pages[currentIndex].color }]}
          onPress={goToNext}
          activeOpacity={0.8}
        >
          {isLast ? (
            <Text style={styles.actionBtnText}>{t.onboardingStart}</Text>
          ) : (
            <View style={styles.actionBtnContent}>
              <Text style={styles.actionBtnText}>{t.onboardingNext}</Text>
              <ChevronRight size={20} color="#fff" />
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  skipBtn: {
    position: 'absolute',
    top: 60,
    right: 24,
    zIndex: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '500',
  },
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingBottom: 120,
  },
  iconCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  iconInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 34,
  },
  subtitleBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  bottomSection: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    gap: 8,
  },
  dot: {
    height: 10,
    borderRadius: 5,
  },
  actionBtn: {
    width: '100%',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  actionBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});
