// Dati per provare il sito in locale sugli emulatori Firebase, senza toccare
// la produzione.
//
// 1) node scripts/dev-emulator-seed.mjs export <file.json>
//    LEGGE (solo lettura) menu e impostazioni dalla produzione e li salva su file.
// 2) FIRESTORE_EMULATOR_HOST=127.0.0.1:8181 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
//    node scripts/dev-emulator-seed.mjs import <file.json>
//    Scrive il menu negli emulatori e aggiunge utenti e prenotazioni finti.
import fs from "node:fs";
import { Timestamp } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { getDb } from "./menu-i18n-lib.mjs";

const COLLECTIONS = [
  "menu_items",
  "menu_categories",
  "menu_ingredients",
  "reservation_settings",
];

const PASSWORD = "prova1234";
const USERS = [
  {
    email: "titolare@prova.it",
    name: "Giuseppe",
    perms: ["reservations", "settings", "menu", "users"],
  },
  { email: "cameriere@prova.it", name: "Marco", perms: ["reservations"] },
  { email: "cucina@prova.it", name: "Anna", perms: ["menu"] },
];

// Le date (Timestamp) non sopravvivono al JSON: si salvano marcate.
const encode = (value) => {
  if (value instanceof Timestamp) return { __ts: value.toMillis() };
  if (Array.isArray(value)) return value.map(encode);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)]));
  }
  return value;
};
const decode = (value) => {
  if (value && typeof value === "object" && "__ts" in value) {
    return Timestamp.fromMillis(value.__ts);
  }
  if (Array.isArray(value)) return value.map(decode);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decode(v)]));
  }
  return value;
};

const [mode, file] = process.argv.slice(2);
if (!["export", "import"].includes(mode) || !file) {
  console.error("Uso: node scripts/dev-emulator-seed.mjs <export|import> <file.json>");
  process.exit(1);
}

if (mode === "export") {
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error("export legge la produzione: togli FIRESTORE_EMULATOR_HOST");
  }
  const db = getDb();
  const dump = {};
  for (const name of COLLECTIONS) {
    const snap = await db.collection(name).get();
    dump[name] = Object.fromEntries(snap.docs.map((doc) => [doc.id, encode(doc.data())]));
    console.log(`${name}: ${snap.size} documenti letti`);
  }
  fs.writeFileSync(file, JSON.stringify(dump));
  console.log(`Scritto ${file}`);
  process.exit(0);
}

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error("import scrive solo sugli emulatori: imposta FIRESTORE_EMULATOR_HOST e FIREBASE_AUTH_EMULATOR_HOST");
}

const db = getDb();
const dump = JSON.parse(fs.readFileSync(file, "utf8"));
for (const name of COLLECTIONS) {
  const entries = Object.entries(dump[name] ?? {});
  for (let start = 0; start < entries.length; start += 400) {
    const batch = db.batch();
    for (const [id, data] of entries.slice(start, start + 400)) {
      batch.set(db.collection(name).doc(id), decode(data));
    }
    await batch.commit();
  }
  console.log(`${name}: ${entries.length} documenti copiati`);
}

const auth = getAuth();
for (const user of USERS) {
  const existing = await auth.getUserByEmail(user.email).catch(() => null);
  const record =
    existing ??
    (await auth.createUser({
      email: user.email,
      password: PASSWORD,
      displayName: user.name,
    }));
  await auth.setCustomUserClaims(record.uid, { perms: user.perms, staff: true });
}
console.log(`Utenti: ${USERS.map((u) => u.email).join(", ")} (password ${PASSWORD})`);

// Prenotazioni finte da oggi in avanti (fuso di Roma).
const romeDay = (offset) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(
    new Date(Date.now() + offset * 86400000),
  );
const now = new Date().toISOString();
const fake = [
  ["Mario Rossi", 0, "20:00", 4, "confirmed", "it"],
  ["Lucia Bianchi", 0, "21:00", 2, "pending", "it"],
  ["Pierre Martin", 1, "20:30", 3, "pending", "fr"],
  ["John Smith", 2, "19:30", 5, "proposed", "en"],
  ["Laura Esposito", 3, "20:00", 6, "confirmed", "it"],
];
for (const [index, [name, offset, time, guests, status, locale]] of fake.entries()) {
  const email = `cliente${index + 1}@example.com`;
  await db.collection("reservations").doc(`finta-${index + 1}`).set({
    customerName: name,
    email,
    emailKey: email,
    phone: "333 0000000",
    date: romeDay(offset),
    time,
    guests,
    notes: index === 0 ? "Seggiolone per un bambino" : "",
    status,
    locale,
    code: `DG-PROVA${index + 1}`,
    arrived: false,
    ownerResponse: "",
    proposedDate: status === "proposed" ? romeDay(offset + 1) : "",
    proposedTime: status === "proposed" ? "20:00" : "",
    createdAt: now,
    updatedAt: now,
    createdAtServer: Timestamp.now(),
    updatedAtServer: Timestamp.now(),
  });
}
console.log(`Prenotazioni finte: ${fake.length}`);
process.exit(0);
