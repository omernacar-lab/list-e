import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from "firebase/app";
import { getReactNativePersistence, initializeAuth, signInAnonymously } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBM0ov0TVHte3sIwNmK2iW31kSQJNEp13o",
  authDomain: "list-e-8a990.firebaseapp.com",
  projectId: "list-e-8a990",
  storageBucket: "list-e-8a990.firebasestorage.app",
  messagingSenderId: "761612692070",
  appId: "1:761612692070:web:8726c5c0eb0cded9dc1ba7",
  measurementId: "G-WPEZKSVES9"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// Anonim oturum: her cihaza kalıcı bir uid verir. Firestore kuralları oda üyeliğini bu uid ile kontrol eder.
// Promise paylaşılıyor ki aynı anda gelen çağrılar iki ayrı anonim kullanıcı oluşturmasın.
let signInPromise: Promise<string> | null = null;

export function ensureSignedIn(): Promise<string> {
  if (!signInPromise) {
    signInPromise = (async () => {
      await auth.authStateReady();
      if (auth.currentUser) return auth.currentUser.uid;
      const { user } = await signInAnonymously(auth);
      return user.uid;
    })().catch((error) => {
      signInPromise = null;
      throw error;
    });
  }
  return signInPromise;
}
