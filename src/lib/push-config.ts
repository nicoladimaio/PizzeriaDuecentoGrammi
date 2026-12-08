// Chiave pubblica "Web Push" del progetto Firebase (Impostazioni progetto ›
// Cloud Messaging › Certificati push web). È pubblica per natura: finisce
// comunque nel codice del browser. Si può sostituire con la variabile
// NEXT_PUBLIC_FIREBASE_VAPID_KEY senza toccare il codice.
export const FIREBASE_VAPID_KEY =
  process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
  "BH9rbXvz5TTFEX2oJGb3nH34S-hT650f5jDWSRXBoJGCovnYbuniyiLLVbSigJG6OUzD2JKln1VuiHdCuibO_uQ";
