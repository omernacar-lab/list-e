import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

// Bildirim davranışını ayarla
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    // SDK 53+ : shouldShowAlert yerine shouldShowBanner + shouldShowList
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  let token = null;

  try {
    if (!Device.isDevice) {
      console.log('Bildirimler sadece fiziksel cihazlarda çalışır');
      return null;
    }

    // Android 13+ izin penceresinin çıkması için kanal izin isteğinden önce oluşturulmalı
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#2ecc71',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Bildirim izni verilmedi');
      return null;
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    console.log('Push token alındı:', token);
  } catch (error) {
    console.log('Bildirim hatası (optional özellik):', error);
    return null;
  }

  return token;
}

// Token üyelik dokümanında tutuluyor: odadan çıkınca doküman silinir, bildirimler de kesilir
export async function savePushToken(roomCode: string, uid: string, token: string) {
  if (!token) return;

  try {
    await setDoc(doc(db, 'rooms', roomCode, 'members', uid), {
      pushToken: token,
      platform: Platform.OS,
    }, { merge: true });
  } catch (error) {
    console.error('Token kaydetme hatası:', error);
  }
}

export function setupNotificationListeners() {
  try {
    // Eski sürümler her bildirimde rozeti 1 yapıyordu ve hiç sıfırlanmıyordu
    Notifications.setBadgeCountAsync(0).catch(() => {});

    // Bildirim geldiğinde
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Bildirim alındı:', notification);
    });

    // Bildirime tıklandığında
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Bildirime tıklandı:', response);
    });

    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  } catch (error) {
    console.log('Bildirim listener hatası (optional):', error);
    return () => {}; // Empty cleanup function
  }
}
