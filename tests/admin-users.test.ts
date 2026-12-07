import { test } from "node:test";
import assert from "node:assert/strict";
import { checkUserChange, type StaffUser } from "../src/lib/admin-users.ts";

const staff = (
  uid: string,
  perms: StaffUser["perms"],
  disabled = false,
): StaffUser => ({
  uid,
  email: `${uid}@example.com`,
  name: uid,
  perms,
  disabled,
  invitePending: false,
  lastSignInAt: null,
});

const ALL: StaffUser["perms"] = ["reservations", "settings", "menu", "users"];

test("non si toglie Utenti all'unico utente attivo che ce l'ha", () => {
  const users = [staff("zio", ALL), staff("cameriere", ["reservations"])];
  assert.match(
    checkUserChange({
      actorUid: "cameriere",
      targetUid: "zio",
      users,
      change: { perms: ["reservations"] },
    }) ?? "",
    /ultimo/i,
  );
});

test("si toglie Utenti se un altro utente attivo ce l'ha", () => {
  const users = [staff("zio", ALL), staff("socio", ALL)];
  assert.equal(
    checkUserChange({
      actorUid: "zio",
      targetUid: "socio",
      users,
      change: { perms: ["menu"] },
    }),
    null,
  );
});

test("un utente disattivato con Utenti non conta come titolare", () => {
  const users = [staff("zio", ALL), staff("vecchio", ALL, true), staff("socio", ALL)];
  assert.notEqual(
    checkUserChange({
      actorUid: "zio",
      targetUid: "socio",
      users: users.filter((u) => u.uid !== "zio").concat(staff("zio", ["menu"])),
      change: { disabled: true },
    }),
    null,
  );
});

test("non ci si disattiva né ci si elimina da soli", () => {
  const users = [staff("zio", ALL), staff("socio", ALL)];
  assert.notEqual(
    checkUserChange({ actorUid: "zio", targetUid: "zio", users, change: { disabled: true } }),
    null,
  );
  assert.notEqual(
    checkUserChange({ actorUid: "zio", targetUid: "zio", users, change: { delete: true } }),
    null,
  );
});

test("non ci si toglie da soli il permesso Utenti", () => {
  const users = [staff("zio", ALL), staff("socio", ALL)];
  assert.notEqual(
    checkUserChange({
      actorUid: "zio",
      targetUid: "zio",
      users,
      change: { perms: ["reservations", "menu"] },
    }),
    null,
  );
});

test("non ci si cambiano da soli i permessi, neanche tenendo Utenti", () => {
  const users = [staff("zio", ALL), staff("socio", ALL)];
  assert.match(
    checkUserChange({
      actorUid: "zio",
      targetUid: "zio",
      users,
      change: { perms: ["menu", "users"] },
    }) ?? "",
    /tuoi permessi/i,
  );
  assert.notEqual(
    checkUserChange({
      actorUid: "zio",
      targetUid: "zio",
      users: [staff("zio", ["menu", "users"]), staff("socio", ALL)],
      change: { perms: ALL },
    }),
    null,
  );
});

test("salvare se stessi con gli stessi permessi (es. solo il nome) è consentito", () => {
  const users = [staff("zio", ALL)];
  assert.equal(
    checkUserChange({
      actorUid: "zio",
      targetUid: "zio",
      users,
      change: { perms: ["users", "menu", "settings", "reservations"] },
    }),
    null,
  );
});

test("non si disattiva né si elimina l'ultimo utente con Utenti", () => {
  const users = [staff("zio", ["menu"]), staff("socio", ALL)];
  assert.notEqual(
    checkUserChange({ actorUid: "zio", targetUid: "socio", users, change: { disabled: true } }),
    null,
  );
  assert.notEqual(
    checkUserChange({ actorUid: "zio", targetUid: "socio", users, change: { delete: true } }),
    null,
  );
});

test("modifiche normali su un altro utente sono consentite", () => {
  const users = [staff("zio", ALL), staff("cameriere", ["reservations"])];
  assert.equal(
    checkUserChange({
      actorUid: "zio",
      targetUid: "cameriere",
      users,
      change: { perms: ["reservations", "settings"], disabled: true },
    }),
    null,
  );
  assert.equal(
    checkUserChange({ actorUid: "zio", targetUid: "cameriere", users, change: { delete: true } }),
    null,
  );
});

test("riattivare l'unico titolare disattivato è consentito", () => {
  const users = [staff("zio", ALL), staff("socio", ALL, true)];
  assert.equal(
    checkUserChange({ actorUid: "zio", targetUid: "socio", users, change: { disabled: false } }),
    null,
  );
});
