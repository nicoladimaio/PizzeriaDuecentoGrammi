import { createHash } from "node:crypto";
import { readPermissions } from "@/lib/admin-permissions";
import { getAdminAuth, getAdminDb, getAdminMessaging } from "@/lib/firebase-admin";
import { newReservationPush } from "@/lib/push-text";
import { getRomeNow } from "@/lib/rome-time";

// Notifiche sul telefono dello staff (Firebase Cloud Messaging).
// Ogni telefono che ha toccato «Avvisami su questo telefono» lascia qui il suo
// indirizzo di notifica; si legge solo dal server (le regole non lo espongono).

const PUSH_TOKENS = "admin_push_tokens";
const OPEN_URL = "/riservato/dashboard?tab=reservations";

const docId = (token: string) => createHash("sha256").update(token).digest("hex");

export const savePushToken = async (uid: string, token: string, userAgent: string) => {
  await getAdminDb()
    .collection(PUSH_TOKENS)
    .doc(docId(token))
    .set({ uid, token, userAgent: userAgent.slice(0, 300), updatedAt: new Date().toISOString() });
};

export const removePushToken = async (uid: string, token: string) => {
  const ref = getAdminDb().collection(PUSH_TOKENS).doc(docId(token));
  const snap = await ref.get();
  if (snap.exists && snap.get("uid") === uid) await ref.delete();
};

/** Errori che vogliono dire "questo telefono non riceve più": si cancella. */
const GONE = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
  "messaging/invalid-argument",
]);

/**
 * Avvisa chi ha attivato le notifiche e può ancora gestire le prenotazioni
 * (utente attivo con il permesso). Non lancia errori: la prenotazione è già
 * salvata e gli altri avvisi (email, Telegram) partono comunque.
 */
export const sendNewReservationPush = async (reservation: {
  customerName: string;
  date: string;
  time: string;
  guests: number;
}) => {
  try {
    const db = getAdminDb();
    const snap = await db.collection(PUSH_TOKENS).get();
    if (snap.empty) return;

    const uids = [...new Set(snap.docs.map((doc) => String(doc.get("uid"))))];
    const users = await getAdminAuth().getUsers(uids.map((uid) => ({ uid })));
    const allowed = new Set(
      users.users
        .filter((user) => !user.disabled && readPermissions(user.customClaims).includes("reservations"))
        .map((user) => user.uid),
    );

    const targets = snap.docs.filter((doc) => allowed.has(String(doc.get("uid"))));
    if (targets.length === 0) return;

    const { title, body } = newReservationPush(reservation, getRomeNow().dateKey);
    const result = await getAdminMessaging().sendEach(
      targets.map((doc) => ({
        token: String(doc.get("token")),
        // Solo dati: la notifica la mostra il nostro service worker
        // (public/pannello-sw.js), con il logo e il link al pannello.
        webpush: {
          headers: { Urgency: "high", TTL: "86400" },
          data: { title, body, url: OPEN_URL },
        },
      })),
    );

    if (result.failureCount > 0) {
      const codes = result.responses.filter((r) => !r.success).map((r) => r.error?.code ?? "?");
      console.warn(`Notifiche: ${result.successCount} inviate, ${result.failureCount} non riuscite (${codes.join(", ")})`);
    }

    await Promise.all(
      result.responses.map((response, index) =>
        !response.success && response.error && GONE.has(response.error.code)
          ? targets[index].ref.delete()
          : null,
      ),
    );
  } catch (error) {
    console.error("Errore invio notifiche sul telefono", error);
  }
};
