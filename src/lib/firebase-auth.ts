import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { USE_FIREBASE_EMULATORS, getClientApp } from "@/lib/firebase";

let emulatorConnected = false;

/** Login Firebase: usato solo dall'area riservata. */
export const getClientAuth = (): Auth => {
  const auth = getAuth(getClientApp());
  if (USE_FIREBASE_EMULATORS && !emulatorConnected) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    emulatorConnected = true;
  }
  return auth;
};
