import {
  connectStorageEmulator,
  getStorage,
  type FirebaseStorage,
} from "firebase/storage";
import { USE_FIREBASE_EMULATORS, getClientApp } from "@/lib/firebase";

let emulatorConnected = false;

/** Archivio foto dei piatti: usato solo dal pannello menu. */
export const getClientStorage = (): FirebaseStorage => {
  const storage = getStorage(getClientApp());
  if (USE_FIREBASE_EMULATORS && !emulatorConnected) {
    connectStorageEmulator(storage, "127.0.0.1", 9199);
    emulatorConnected = true;
  }
  return storage;
};
