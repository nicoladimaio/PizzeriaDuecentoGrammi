import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatDayLabel,
  formatFullDay,
  formatLongDate,
  formatPrice,
} from "../src/lib/admin-format.ts";

test("formatDayLabel: oggi, domani, ieri", () => {
  assert.equal(formatDayLabel("2026-12-07", "2026-12-07"), "Oggi");
  assert.equal(formatDayLabel("2026-12-08", "2026-12-07"), "Domani");
  assert.equal(formatDayLabel("2026-12-06", "2026-12-07"), "Ieri");
});

test("formatDayLabel: altri giorni con giorno e mese brevi", () => {
  assert.equal(formatDayLabel("2026-12-09", "2026-12-07"), "Mer 9 dic");
  assert.equal(formatDayLabel("2026-12-31", "2026-12-30"), "Domani");
  assert.equal(formatDayLabel("2026-12-24", "2026-12-07"), "Gio 24 dic");
});

test("formatDayLabel: anno diverso da quello di oggi", () => {
  assert.equal(formatDayLabel("2027-01-05", "2026-12-07"), "Mar 5 gen 2027");
  assert.equal(formatDayLabel("2027-01-01", "2026-12-31"), "Domani");
});

test("formatLongDate scrive la data per esteso", () => {
  assert.equal(formatLongDate("2026-12-24"), "gio 24 dicembre 2026");
});

test("formatPrice usa la virgola e il simbolo dell'euro", () => {
  assert.equal(formatPrice(3.5), "3,50 €");
  assert.equal(formatPrice(12), "12,00 €");
});

test("formatFullDay: giorno per esteso, anno solo se diverso", () => {
  assert.equal(formatFullDay("2026-12-09", "2026-12-08"), "Mercoledì 9 dicembre");
  assert.equal(formatFullDay("2027-01-01", "2026-12-08"), "Venerdì 1 gennaio 2027");
});
