// Dà tutti i permessi dell'area riservata a un account esistente (il titolare).
// Si usa una volta, prima del deploy che introduce i permessi.
//
//   npm run admin:bootstrap -- <email> --dry   mostra l'utente e i claim attuali
//   npm run admin:bootstrap -- <email>         assegna i permessi
//
// Con FIREBASE_AUTH_EMULATOR_HOST impostata lavora sull'emulatore (progetto demo-dg).
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { loadEnvFile } from "./menu-i18n-lib.mjs";

const ALL_PERMISSIONS = ["reservations", "settings", "menu", "users"];

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const email = args.find((arg) => !arg.startsWith("--"))?.trim().toLowerCase();

if (!email) {
  console.error("Uso: npm run admin:bootstrap -- <email> [--dry]");
  process.exit(1);
}

const initApp = () => {
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    return initializeApp({ projectId: "demo-dg" });
  }
  loadEnvFile(".env.local");
  loadEnvFile(".env");
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } =
    process.env;
  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
    throw new Error("Credenziali Firebase Admin mancanti in .env / .env.local");
  }
  return initializeApp({
    credential: cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    }),
  });
};

const auth = getAuth(initApp());
const user = await auth.getUserByEmail(email);
const claims = user.customClaims ?? {};

console.log(`Utente: ${user.email} (uid ${user.uid})`);
console.log(`Claim attuali: ${JSON.stringify(claims)}`);

if (dry) {
  console.log(`[a secco] Assegnerei perms = ${JSON.stringify(ALL_PERMISSIONS)}`);
  process.exit(0);
}

await auth.setCustomUserClaims(user.uid, {
  ...claims,
  perms: ALL_PERMISSIONS,
  staff: true,
});
if (!user.displayName) {
  await auth.updateUser(user.uid, { displayName: "Titolare" });
}
const updated = await auth.getUser(user.uid);
console.log(`Claim nuovi: ${JSON.stringify(updated.customClaims)}`);
console.log("Fatto. Al prossimo accesso (o entro un'ora) valgono i permessi.");
