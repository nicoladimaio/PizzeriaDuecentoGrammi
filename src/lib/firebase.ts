import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from "firebase/firestore";

// Solo app e database: è quello che serve alle pagine pubbliche (home, menu).
// Login e archivio foto sono in firebase-auth.ts e firebase-storage.ts, così
// il loro codice viene scaricato solo nell'area riservata.

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let cachedApp: FirebaseApp | null = null;

export const getClientApp = (): FirebaseApp => {
  if (typeof window === "undefined") {
    throw new Error("Firebase client disponibile solo nel browser.");
  }

  if (cachedApp) return cachedApp;

  if (!firebaseConfig.apiKey) {
    throw new Error("Config Firebase mancante: controlla .env.local");
  }

  cachedApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return cachedApp;
};

/**
 * Prove in locale sugli emulatori Firebase (`npm run dev:emulator`): con
 * NEXT_PUBLIC_FIREBASE_EMULATORS=1 il browser usa dati finti. Su Netlify la
 * variabile non esiste e non cambia nulla.
 */
export const USE_FIREBASE_EMULATORS =
  process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1";

let dbEmulatorConnected = false;

export const getClientDb = (): Firestore => {
  const db = getFirestore(getClientApp());
  if (USE_FIREBASE_EMULATORS && !dbEmulatorConnected) {
    connectFirestoreEmulator(db, "127.0.0.1", 8181);
    dbEmulatorConnected = true;
  }
  return db;
};
