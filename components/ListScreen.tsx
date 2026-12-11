import * as Clipboard from 'expo-clipboard';
import { LogOut, Plus, ShoppingBasket } from 'lucide-react-native';
import * as Linking from 'expo-linking';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAppColors } from '../constants/colors';
import { useApp } from '../context/AppContext';
import { useI18n } from '../context/I18nContext';
import { FrequentItem, ListItem } from '../types';
import { widgetEkleBaglantisiMi } from '../utils/widget';

// Uygulamayı açan bağlantı oturum boyunca aynı kalır; odadan çıkıp girince klavye tekrar açılmasın
let acilisBaglantisiIslendi = false;

export default function ListScreen() {
  const colors = useAppColors();
  const { t } = useI18n();
  const {
    roomCode,
    liste,
    sikBitenler,
    input,
    setInput,
    miktar,
    setMiktar,
    cizilenler,
    cikisYap,
    ekle,
    satinAlindi,
  } = useApp();

  const handleLogout = () => {
    Alert.alert(
      t.listLogoutTitle,
      t.listLogoutMessage,
      [
        { text: t.cancel, style: 'cancel' },
        { text: t.listLogoutBtn, onPress: cikisYap, style: 'destructive' },
      ]
    );
  };

  // Widget'taki "+" düğmesi: yazma kutusunu klavye açık şekilde getir
  const inputRef = useRef<TextInput>(null);
  useEffect(() => {
    const odaklan = (url: string | null) => {
      if (widgetEkleBaglantisiMi(url)) {
        setTimeout(() => inputRef.current?.focus(), 300);
      }
    };
    if (!acilisBaglantisiIslendi) {
      acilisBaglantisiIslendi = true;
      Linking.getInitialURL().then(odaklan).catch(() => {});
    }
    const dinleyici = Linking.addEventListener('url', ({ url }) => odaklan(url));
    return () => dinleyici.remove();
  }, []);

  const [loading, setLoading] = useState(false);
  const handleAddItem = async () => {
    if (loading) return;
    setLoading(true);
    const eklendi = await ekle(input, miktar);
    // Input burada temizleniyor; sık bitenlerden ekleme yazılan metni silmesin
    if (eklendi) {
      setInput('');
      setMiktar('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setLoading(false);
  };

  const handleCopyRoomCode = async () => {
    await Clipboard.setStringAsync(roomCode);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(t.listCopyTitle, t.listCopyMessage(roomCode));
  };

  const renderListItem = ({ item }: { item: ListItem }) => {
    const isCizili = cizilenler.includes(item.id);
    return (
      <TouchableOpacity
        style={[styles.item, { backgroundColor: colors.cardBackground, borderColor: colors.itemBorder }, isCizili && styles.ciziliItem]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          satinAlindi(item);
        }}
      >
        <Text style={[styles.itemText, { color: colors.text }, isCizili && { textDecorationLine: 'line-through' as const, color: colors.textLight }]}>
          {item.isim}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderFrequentItem = ({ item }: { item: FrequentItem }) => (
    <TouchableOpacity
      style={[styles.frequentBtn, { backgroundColor: colors.lightGreen, borderColor: colors.primary }]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        ekle(item.urunIsmi);
      }}
    >
      <Text style={[styles.frequentBtnText, { color: colors.primaryDark }]}>{item.urunIsmi} +</Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={[styles.logoutBtn, { backgroundColor: colors.logoutBackground, borderColor: colors.border }]} onPress={handleLogout}>
          <LogOut size={20} color={colors.textLight} />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <ShoppingBasket size={30} color={colors.primaryDark} />
          <Text style={[styles.title, { color: colors.primaryDark }]}>List-e</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <TouchableOpacity style={[styles.roomInfo, { backgroundColor: colors.cardBackground }]} onPress={handleCopyRoomCode}>
        <Text style={[styles.roomText, { color: colors.textLight }]}>{t.listRoomLabel} <Text style={[styles.roomCode, { color: colors.text }]}>{roomCode}</Text></Text>
        <Text style={[styles.copyHint, { color: colors.textLight }]}>{t.listCopyHint}</Text>
      </TouchableOpacity>

      {/* Input Group */}
      <View style={[styles.inputGroup, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
        <TextInput
          ref={inputRef}
          style={[styles.productInput, { color: colors.text }]}
          value={input}
          onChangeText={setInput}
          placeholder={t.listInputPlaceholder}
          placeholderTextColor={colors.textLight}
          maxLength={60}
        />
        <TextInput
          style={[styles.quantityInput, { borderLeftColor: colors.quantityBorder, color: colors.text }]}
          value={miktar}
          onChangeText={setMiktar}
          placeholder={t.listQuantityPlaceholder}
          placeholderTextColor={colors.textLight}
          maxLength={10}
        />
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.5 }]}
          onPress={handleAddItem}
          disabled={loading}
        >
          <Plus size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* List Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textLight }]}>{t.listSectionTitle}</Text>
        {liste.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textLight }]}>{t.listEmptyText}</Text>
        ) : (
          <FlatList
            data={liste}
            renderItem={renderListItem}
            keyExtractor={(item) => item.id}
            style={styles.list}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>

      {/* Frequent Items */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textLight }]}>{t.listFrequentTitle}</Text>
        <FlatList
          data={sikBitenler}
          renderItem={renderFrequentItem}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.frequentList}
          contentContainerStyle={styles.frequentListContent}
          keyboardShouldPersistTaps="handled"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  logoutBtn: {
    borderWidth: 1,
    padding: 8,
    borderRadius: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  roomInfo: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 20,
  },
  roomText: {
    fontSize: 14,
  },
  roomCode: {
    fontWeight: 'bold',
  },
  copyHint: {
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
  },
  inputGroup: {
    flexDirection: 'row',
    padding: 6,
    borderRadius: 18,
    borderWidth: 2,
    marginHorizontal: 20,
    marginBottom: 25,
    alignItems: 'center',
  },
  productInput: {
    flex: 3,
    padding: 12,
    fontSize: 16,
  },
  quantityInput: {
    width: 60,
    borderLeftWidth: 1,
    padding: 12,
    textAlign: 'center',
    fontSize: 16,
  },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 15,
  },
  list: {
    maxHeight: 300,
  },
  item: {
    padding: 15,
    marginBottom: 10,
    borderRadius: 15,
    borderWidth: 1,
  },
  ciziliItem: {
    opacity: 0.5,
  },
  itemText: {
    fontSize: 16,
    fontWeight: '500',
  },
  emptyText: {
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 40,
  },
  frequentList: {
    maxHeight: 50,
  },
  frequentListContent: {
    gap: 8,
  },
  frequentBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  frequentBtnText: {
    fontWeight: '600',
    fontSize: 14,
  },
});
