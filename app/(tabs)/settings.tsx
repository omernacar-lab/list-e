import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Linking, Alert } from 'react-native';
import { Info, ExternalLink, FileText, Shield, Trash2, Globe, ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { useAppColors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';
import { useI18n, Language } from '@/context/I18nContext';

export default function SettingsScreen() {
  const appVersion = Constants.expoConfig?.version ?? '';
  const colors = useAppColors();
  const { roomCode, clearRoomStats } = useApp();
  const { t, language, setLanguage } = useI18n();

  const languageLabels: Record<Language, string> = {
    tr: 'Türkçe',
    en: 'English',
  };

  const openLink = async (url: string, title: string) => {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert(t.error, t.linkOpenError(title));
    }
  };

  const showAbout = () => {
    Alert.alert(
      t.settingsAboutTitle,
      t.settingsAboutMessage,
      [{ text: t.ok }]
    );
  };

  const handleLanguageChange = () => {
    const options = [
      { text: 'Türkçe', onPress: () => { setLanguage('tr'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } },
      { text: 'English', onPress: () => { setLanguage('en'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } },
      { text: t.cancel, style: 'cancel' as const },
    ];
    Alert.alert(t.settingsLanguage, t.settingsLanguageDesc, options);
  };

  const handleClearStats = () => {
    if (!roomCode) {
      Alert.alert(t.warning, t.settingsNeedRoom);
      return;
    }

    Alert.alert(
      t.settingsClearConfirmTitle,
      t.settingsClearConfirmMessage(roomCode),
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.settingsClearBtn,
          style: 'destructive',
          onPress: async () => {
            try {
              await clearRoomStats();
              Alert.alert(t.settingsClearSuccess, t.settingsClearSuccessMsg);
            } catch (error) {
              Alert.alert(t.settingsClearError, t.settingsClearErrorMsg);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.cardBackground, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>{t.settingsTitle}</Text>
        <Text style={[styles.subtitle, { color: colors.textLight }]}>v{appVersion}</Text>
      </View>

      {/* Language */}
      <View style={styles.section}>
        <TouchableOpacity style={[styles.card, { backgroundColor: colors.cardBackground }]} onPress={handleLanguageChange}>
          <View style={styles.cardHeader}>
            <Globe size={24} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>{t.settingsLanguage}</Text>
              <Text style={[styles.cardSubtitle, { color: colors.textLight }]}>{languageLabels[language]}</Text>
            </View>
          </View>
          <ChevronRight size={20} color={colors.textLight} />
        </TouchableOpacity>
      </View>

      {/* Clear Stats */}
      {roomCode && (
        <View style={styles.section}>
          <TouchableOpacity 
            style={[styles.card, styles.dangerCard, { backgroundColor: colors.cardBackground }]} 
            onPress={handleClearStats}
          >
            <View style={styles.cardHeader}>
              <Trash2 size={24} color={colors.error} />
              <Text style={[styles.cardTitle, { color: colors.error }]}>{t.settingsClearStats}</Text>
            </View>
          </TouchableOpacity>
          <Text style={[styles.warningText, { color: colors.textLight }]}>
            {t.settingsClearWarning}
          </Text>
        </View>
      )}

      {/* About */}
      <View style={styles.section}>
        <TouchableOpacity style={[styles.card, { backgroundColor: colors.cardBackground }]} onPress={showAbout}>
          <View style={styles.cardHeader}>
            <FileText size={24} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t.settingsAbout}</Text>
          </View>
          <ExternalLink size={20} color={colors.textLight} />
        </TouchableOpacity>
      </View>

      {/* Privacy Policy */}
      <View style={styles.section}>
        <TouchableOpacity 
          style={[styles.card, { backgroundColor: colors.cardBackground }]} 
          onPress={() => openLink('https://omernacar-lab.github.io/list-e/', t.settingsPrivacy)}
        >
          <View style={styles.cardHeader}>
            <Shield size={24} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t.settingsPrivacy}</Text>
          </View>
          <ExternalLink size={20} color={colors.textLight} />
        </TouchableOpacity>
      </View>

      {/* Support */}
      <View style={styles.section}>
        <TouchableOpacity 
          style={[styles.card, { backgroundColor: colors.cardBackground }]} 
          onPress={() => openLink('mailto:omer_nacar@hotmail.com?subject=List-e Destek Talebi', t.settingsSupport)}
        >
          <View style={styles.cardHeader}>
            <Info size={24} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t.settingsSupport}</Text>
          </View>
          <ExternalLink size={20} color={colors.textLight} />
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textLight }]}>{t.settingsFooter}</Text>
        <Text style={[styles.footerSubtext, { color: colors.textLight }]}>{t.settingsFooterSub}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
  },
  section: {
    padding: 20,
  },
  card: {
    padding: 20,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  dangerCard: {
    borderWidth: 1,
    borderColor: '#e74c3c',
  },
  warningText: {
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  footer: {
    padding: 40,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    textAlign: 'center',
  },
  footerSubtext: {
    fontSize: 12,
    marginTop: 5,
    textAlign: 'center',
  },
});
