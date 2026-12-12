import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ShoppingCart } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { useAppColors } from '../constants/colors';
import { useI18n } from '../context/I18nContext';

export default function HomeScreen() {
  const { odayaGir } = useApp();
  const colors = useAppColors();
  const { t } = useI18n();
  const [inputCode, setInputCode] = useState('');
  // Odaya girilirken ikinci dokunuş yeni bir oda açmasın
  const [busy, setBusy] = useState(false);

  const generateRoomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const katil = async (code: string) => {
    if (busy) return;
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await odayaGir(code);
    } catch (error) {
      console.error('Odaya giriş hatası:', error);
      Alert.alert(t.error, t.homeJoinError);
      setBusy(false);
    }
  };

  // Tek dokunuş: kodu üret ve odaya gir. Davet etmek liste ekranında.
  const handleCreate = () => {
    katil(generateRoomCode());
  };

  const handleJoin = () => {
    if (inputCode.length === 6) {
      katil(inputCode);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoWrapper}>
          <ShoppingCart size={48} color={colors.primary} strokeWidth={2.5} />
        </View>
        <Text style={[styles.brandName, { color: colors.primaryDark }]}>List-e</Text>
        <Text style={[styles.tagline, { color: colors.textLight }]}>{t.homeTagline}</Text>
      </View>

      {/* Create Room Card */}
      <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>{t.homeCreateTitle}</Text>
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: colors.primary }, busy && styles.disabledBtn]}
          onPress={handleCreate}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="white" /> : <Text style={styles.primaryBtnText}>{t.homeCreateBtn}</Text>}
        </TouchableOpacity>
      </View>

      {/* Join Room Card */}
      <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>{t.homeJoinTitle}</Text>
        <TextInput
          style={[styles.codeInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
          placeholder={t.homeCodePlaceholder}
          value={inputCode}
          onChangeText={(text) => setInputCode(text.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          maxLength={6}
          autoCapitalize="characters"
          placeholderTextColor={colors.textLight}
        />
        <TouchableOpacity
          style={[styles.secondaryBtn, { backgroundColor: colors.primary }, (inputCode.length < 6 || busy) && styles.disabledBtn]}
          onPress={handleJoin}
          disabled={inputCode.length < 6 || busy}
        >
          <Text style={styles.secondaryBtnText}>{t.homeJoinBtn}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 80,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoWrapper: {
    marginBottom: 10,
  },
  brandName: {
    fontSize: 48,
    fontWeight: '800',
    marginTop: 10,
  },
  tagline: {
    fontSize: 14,
    marginTop: 5,
  },
  card: {
    padding: 25,
    borderRadius: 20,
    width: '100%',
    maxWidth: 350,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
    textAlign: 'center',
  },
  primaryBtn: {
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  codeInput: {
    borderWidth: 2,
    borderRadius: 15,
    padding: 15,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 15,
  },
  secondaryBtn: {
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  disabledBtn: {
    opacity: 0.4,
  },
});
