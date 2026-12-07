import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_INACTIVITY_LIMIT_MS,
  createActivityStore,
} from "../src/lib/admin-activity.ts";

const blockedStorage = () => {
  throw new DOMException("blocked", "SecurityError");
};

const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
};

test("browser che blocca i dati: subito dopo l'accesso la sessione non è scaduta", () => {
  let now = 1_000_000;
  const store = createActivityStore(blockedStorage, () => now);
  store.mark(true);
  assert.equal(store.isExpired(), false);
  now += ADMIN_INACTIVITY_LIMIT_MS + 1;
  assert.equal(store.isExpired(), true);
});

test("senza nessuna attività registrata la sessione è scaduta", () => {
  const store = createActivityStore(memoryStorage, () => 5);
  assert.equal(store.isExpired(), true);
});

test("l'attività salvata nel browser vale anche per una pagina appena aperta", () => {
  const storage = memoryStorage();
  let now = 2_000_000;
  createActivityStore(() => storage, () => now).mark(true);
  now += 60_000;
  const reopened = createActivityStore(() => storage, () => now);
  assert.equal(reopened.isExpired(), false);
});

test("clear: dopo l'uscita la sessione è scaduta, anche senza dati nel browser", () => {
  const store = createActivityStore(blockedStorage, () => 10);
  store.mark(true);
  store.clear();
  assert.equal(store.isExpired(), true);
});
