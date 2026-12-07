import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_PERMISSION_LABELS,
  hasAnyPermission,
  readPermissions,
} from "../src/lib/admin-permissions.ts";

test("readPermissions tiene solo i permessi validi, senza doppioni e in ordine", () => {
  assert.deepEqual(
    readPermissions({ perms: ["menu", "x", "menu", "users"] }),
    ["menu", "users"],
  );
  assert.deepEqual(
    readPermissions({ perms: ["users", "reservations"] }),
    ["reservations", "users"],
  );
});

test("readPermissions ignora un claim perms che non è una lista", () => {
  assert.deepEqual(readPermissions({ perms: "menu" }), []);
  assert.deepEqual(readPermissions({}), []);
  assert.deepEqual(readPermissions(undefined), []);
  assert.deepEqual(readPermissions(null), []);
});

test("hasAnyPermission basta uno dei permessi richiesti", () => {
  assert.equal(hasAnyPermission(["menu"], ["reservations", "settings"]), false);
  assert.equal(hasAnyPermission(["settings"], ["reservations", "settings"]), true);
  assert.equal(hasAnyPermission(["menu"], "menu"), true);
  assert.equal(hasAnyPermission([], "menu"), false);
});

test("i nomi brevi delle pastiglie stanno sulla riga", () => {
  assert.equal(ADMIN_PERMISSION_LABELS.reservations.short, "Prenotazioni");
  assert.equal(ADMIN_PERMISSION_LABELS.settings.short, "Orari");
  assert.equal(ADMIN_PERMISSION_LABELS.menu.short, "Menu");
  assert.equal(ADMIN_PERMISSION_LABELS.users.short, "Utenti");
});
