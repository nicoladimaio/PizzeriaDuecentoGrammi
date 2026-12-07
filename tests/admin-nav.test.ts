import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canOpenSection,
  permissionsSummary,
  sectionTitle,
  visibleNavItems,
} from "../src/lib/admin-nav.ts";
import type { AdminPermission } from "../src/lib/admin-permissions.ts";

const ALL: AdminPermission[] = ["reservations", "settings", "menu", "users"];
const sections = (perms: AdminPermission[]) =>
  visibleNavItems(perms).map((item) => item.section);

test("il cameriere vede Home e Prenotazioni", () => {
  assert.deepEqual(sections(["reservations"]), ["home", "reservations"]);
});

test("la cucina vede Home e Menu", () => {
  assert.deepEqual(sections(["menu"]), ["home", "menu"]);
});

test("il titolare vede tutto, in ordine fisso e con i nomi", () => {
  assert.deepEqual(sections(ALL), ["home", "reservations", "menu", "settings", "users"]);
  assert.deepEqual(
    visibleNavItems(ALL).map((item) => item.label),
    ["Home", "Prenotazioni", "Menu", "Impostazioni", "Utenti"],
  );
});

test("la home si apre sempre, il resto solo col permesso", () => {
  assert.equal(canOpenSection([], "home"), true);
  assert.equal(canOpenSection(["menu"], "users"), false);
  assert.equal(canOpenSection(["menu"], "menu"), true);
});

test("riassunto dei permessi", () => {
  assert.equal(permissionsSummary(ALL), "Tutti i permessi");
  assert.equal(permissionsSummary(["reservations", "menu"]), "Prenotazioni, Menu");
  assert.equal(permissionsSummary(["settings"]), "Impostazioni");
  assert.equal(permissionsSummary([]), "Nessun permesso");
});

test("titolo della sezione", () => {
  assert.equal(sectionTitle("home", "Giuseppe"), "Ciao Giuseppe");
  assert.equal(sectionTitle("home", ""), "Ciao");
  assert.equal(sectionTitle("menu", "x"), "Menu");
  assert.equal(sectionTitle("settings", "x"), "Impostazioni");
});
