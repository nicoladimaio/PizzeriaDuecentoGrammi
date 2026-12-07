import { test } from "node:test";
import assert from "node:assert/strict";
import { describeServiceSummary } from "../src/lib/settings-summary.ts";

const base = {
  workingDays: [0, 1, 2, 3, 4, 5, 6],
  openTime: "19:00",
  closeTime: "23:30",
  slotMinutes: 30,
  capacityPerSlot: 100,
};

test("tutti i giorni aperti", () => {
  assert.deepEqual(describeServiceSummary(base), {
    title: "Aperti tutti i giorni, 19:00 – 23:30",
    detail: "Un turno ogni 30 minuti · 100 coperti per fascia",
  });
});

test("chiuso il lunedì", () => {
  const { title } = describeServiceSummary({ ...base, workingDays: [2, 3, 4, 5, 6, 0] });
  assert.equal(title, "Aperti Mar - Dom, 19:00 – 23:30");
});

test("nessun giorno aperto", () => {
  const { title } = describeServiceSummary({ ...base, workingDays: [] });
  assert.equal(title, "Chiusi tutti i giorni");
});

test("un solo coperto e turni da 15", () => {
  const { detail } = describeServiceSummary({ ...base, slotMinutes: 15, capacityPerSlot: 1 });
  assert.equal(detail, "Un turno ogni 15 minuti · 1 coperto per fascia");
});
