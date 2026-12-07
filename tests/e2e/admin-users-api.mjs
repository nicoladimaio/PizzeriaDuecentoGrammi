// Prova delle API utenti e permessi su emulatori Auth+Firestore con next dev (porta 3123).
// Si lancia con: npm run test:users-api  (nessun dato reale, Resend con chiave finta).
import { spawn } from "node:child_process";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const AUTH = "127.0.0.1:9099";
const auth = getAuth(initializeApp({ projectId: "demo-dg" }));
const BASE = "http://localhost:3123";
let failures = 0;
const check = (label, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label} ${extra}`);
  if (!ok) failures += 1;
};

const signIn = async (email) => {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "segreta123", returnSecureToken: true }),
  });
  return (await r.json()).idToken;
};
const api = async (token, path, method = "GET", body) => {
  const r = await fetch(BASE + path, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
};

const zio = await auth.createUser({ email: "zio@example.com", password: "segreta123", displayName: "Giuseppe" });
await auth.setCustomUserClaims(zio.uid, { perms: ["reservations", "settings", "menu", "users"], staff: true });
const cam = await auth.createUser({ email: "cam@example.com", password: "segreta123", displayName: "Cameriere" });
await auth.setCustomUserClaims(cam.uid, { perms: ["reservations"], staff: true });
await auth.createUser({ email: "estraneo@example.com", password: "segreta123" });
const oldAdmin = await auth.createUser({ email: "mail@duecentogrammi.it", password: "segreta123" });

const env = { ...process.env, FIREBASE_AUTH_EMULATOR_HOST: AUTH, FIRESTORE_EMULATOR_HOST: "127.0.0.1:8181",
  RESEND_API_KEY: "re_finta_per_test", TURNSTILE_SECRET_KEY: "", TELEGRAM_BOT_TOKEN: "x", TELEGRAM_CHAT_ID: "" };
const dev = spawn("npx", ["next", "dev", "-p", "3123"], { env, shell: true, stdio: "ignore" });
try {
  for (let i = 0; i < 90; i++) { try { await fetch(BASE + "/api/admin/users"); break; } catch { await new Promise(r => setTimeout(r, 1000)); } }

  let tZio = await signIn("zio@example.com");
  let tCam = await signIn("cam@example.com");
  const tOld = await signIn("mail@duecentogrammi.it");

  let r = await api(tZio, "/api/admin/users");
  check("zio vede elenco", r.status === 200, r.status);
  const all0 = r.data.users ?? [];
  check("elenco senza estraneo/vecchio admin", r.data.users?.length === 2, JSON.stringify(r.data.users?.map(u => u.email)));
  check("solo prenotazioni: elenco utenti negato", (await api(tCam, "/api/admin/users")).status === 403);
  check("vecchia email senza permessi: negato", (await api(tOld, "/api/admin/reservations/settings")).status === 403);
  check("senza token: 401", (await fetch(BASE + "/api/admin/users")).status === 401);
  check("cameriere legge impostazioni", (await api(tCam, "/api/admin/reservations/settings")).status === 200);
  r = await api(tCam, "/api/admin/reservations/settings", "POST", {});
  check("cameriere non salva impostazioni", r.status === 403, r.status);
  check("cameriere non rivalida menu", (await api(tCam, "/api/admin/menu/revalidate", "POST", {})).status === 403);

  r = await api(tZio, `/api/admin/users/${zio.uid}`, "PATCH", { perms: ["menu"] });
  check("zio non si toglie Utenti", r.status === 409, r.data.error);
  r = await api(tZio, `/api/admin/users/${zio.uid}`, "PATCH", { disabled: true });
  check("zio non si disattiva", r.status === 409, r.data.error);
  r = await api(tZio, `/api/admin/users/${zio.uid}`, "DELETE");
  check("zio non si elimina", r.status === 409, r.data.error);

  r = await api(tZio, "/api/admin/users", "POST", { name: "Nuovo", email: "  NUOVO@Example.com ", perms: ["menu"] });
  check("crea utente (email normalizzata)", r.status === 200 && r.data.user?.email === "nuovo@example.com", JSON.stringify(r.data));
  check("invito fallito segnalato (Resend finto)", r.data.inviteSent === false);
  check("nuovo utente senza password: invito in attesa", r.data.user?.invitePending === true);
  check("zio con password: non in attesa", all0.find(u => u.email === "zio@example.com")?.invitePending === false);
  r = await api(tZio, "/api/admin/users", "POST", { name: "Nuovo bis", email: "nuovo@example.com", perms: ["reservations"] });
  const all = (await api(tZio, "/api/admin/users")).data.users;
  check("stessa email: nessun doppione, permessi aggiornati", all.filter(u => u.email === "nuovo@example.com").length === 1 && JSON.stringify(all.find(u => u.email === "nuovo@example.com").perms) === '["reservations"]');
  r = await api(tZio, "/api/admin/users", "POST", { name: "Estraneo", email: "estraneo@example.com", perms: ["menu"] });
  check("account esistente non staff diventa staff", r.status === 200 && r.data.user.perms[0] === "menu");
  check("permessi vuoti rifiutati", (await api(tZio, "/api/admin/users", "POST", { name: "X", email: "x@example.com", perms: [] })).status === 400);
  check("permesso inventato rifiutato", (await api(tZio, "/api/admin/users", "POST", { name: "X", email: "x@example.com", perms: ["admin"] })).status === 400);

  r = await api(tZio, `/api/admin/users/${cam.uid}`, "PATCH", { perms: ["reservations", "settings"] });
  check("zio cambia permessi cameriere", r.status === 200, r.status);
  check("vecchio token del cameriere revocato", (await api(tCam, "/api/admin/reservations/settings")).status === 401);
  tCam = await signIn("cam@example.com");
  check("nuovo token: cameriere salva impostazioni (validazione)", [200, 400].includes((await api(tCam, "/api/admin/reservations/settings", "POST", {})).status));

  r = await api(tZio, `/api/admin/users/${cam.uid}`, "PATCH", { disabled: true });
  check("disattiva cameriere", r.status === 200 && r.data.user.disabled === true);
  check("token cameriere disattivato rifiutato", (await api(tCam, "/api/admin/reservations/settings")).status === 401);

  r = await api(tZio, `/api/admin/users/${cam.uid}`, "DELETE");
  check("elimina cameriere", r.status === 200);
} finally {
  dev.kill();
  spawn("taskkill", ["/F", "/T", "/PID", String(dev.pid)], { shell: true });
}
console.log(failures === 0 ? "ALL PASS" : `FAILURES: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
