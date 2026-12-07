// Regole Firestore e Storage sull'emulatore: si lancia con `npm run test:rules`
// (avvia gli emulatori con il progetto finto "demo-dg", nessun dato reale).

import { after, before, beforeEach, describe, test } from "node:test";
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getBytes, ref, uploadString } from "firebase/storage";

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-dg",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
    storage: { rules: readFileSync("storage.rules", "utf8") },
  });
});

after(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "reservations/r1"), { code: "DG-AAAAAA" });
    await setDoc(doc(db, "reservation_status/DG-AAAAAA"), { status: "pending" });
    await setDoc(doc(db, "menu_items/i1"), { nome: "Margherita" });
    await setDoc(doc(db, "menu_categories/c1"), { nome: "Pizze" });
    await setDoc(doc(db, "menu_ingredients/g1"), { nome: "Basilico" });
    await setDoc(doc(db, "reservation_settings/default"), { capacityPerSlot: 20 });
    await uploadString(ref(context.storage(), "menu-items/foto.webp"), "x");
  });
});

const user = (claims) => env.authenticatedContext("u1", claims).firestore();
const storageOf = (claims) => env.authenticatedContext("u1", claims).storage();

const canReadWrite = async (db, path) => {
  await assertSucceeds(getDoc(doc(db, path)));
  await assertSucceeds(setDoc(doc(db, path), { touched: true }, { merge: true }));
};

const cannotReadWrite = async (db, path) => {
  await assertFails(getDoc(doc(db, path)));
  await assertFails(setDoc(doc(db, path), { touched: true }, { merge: true }));
};

const RESERVATION_PATHS = ["reservations/r1", "reservation_status/DG-AAAAAA"];
const MENU_PATHS = ["menu_items/i1", "menu_categories/c1", "menu_ingredients/g1"];

describe("prenotazioni", () => {
  test("permesso reservations: lettura e scrittura consentite", async () => {
    const db = user({ perms: ["reservations"] });
    for (const path of RESERVATION_PATHS) await canReadWrite(db, path);
  });

  test("solo menu: prenotazioni negate", async () => {
    const db = user({ perms: ["menu"] });
    for (const path of RESERVATION_PATHS) await cannotReadWrite(db, path);
  });

  test("claim perms non lista: negato", async () => {
    const db = user({ perms: "reservations" });
    for (const path of RESERVATION_PATHS) await cannotReadWrite(db, path);
  });

  test("vecchia email admin senza permessi: negato", async () => {
    const db = user({ email: "mail@duecentogrammi.it", email_verified: true });
    for (const path of RESERVATION_PATHS) await cannotReadWrite(db, path);
  });

  test("anonimo: negato", async () => {
    const db = env.unauthenticatedContext().firestore();
    for (const path of RESERVATION_PATHS) await cannotReadWrite(db, path);
  });
});

describe("menu", () => {
  test("permesso menu: lettura e scrittura consentite", async () => {
    const db = user({ perms: ["menu"] });
    for (const path of MENU_PATHS) await canReadWrite(db, path);
  });

  test("solo prenotazioni e impostazioni: menu negato", async () => {
    const db = user({ perms: ["reservations", "settings", "users"] });
    for (const path of MENU_PATHS) await cannotReadWrite(db, path);
  });
});

describe("impostazioni prenotazioni", () => {
  test("chiuse dal browser anche con tutti i permessi", async () => {
    const db = user({ perms: ["reservations", "settings", "menu", "users"] });
    await cannotReadWrite(db, "reservation_settings/default");
  });
});

describe("foto del menu (Storage)", () => {
  test("scrittura solo con permesso menu", async () => {
    await assertSucceeds(
      uploadString(ref(storageOf({ perms: ["menu"] }), "menu-items/nuova.webp"), "x"),
    );
    await assertFails(
      uploadString(
        ref(storageOf({ perms: ["reservations"] }), "menu-items/nuova.webp"),
        "x",
      ),
    );
    await assertFails(
      uploadString(
        ref(storageOf({ email: "mail@duecentogrammi.it" }), "menu-items/nuova.webp"),
        "x",
      ),
    );
  });

  test("lettura pubblica", async () => {
    const storage = env.unauthenticatedContext().storage();
    await assertSucceeds(getBytes(ref(storage, "menu-items/foto.webp")));
  });

  test("fuori da menu-items nessuno scrive", async () => {
    await assertFails(
      uploadString(
        ref(storageOf({ perms: ["menu", "users"] }), "altro/file.txt"),
        "x",
      ),
    );
  });
});
