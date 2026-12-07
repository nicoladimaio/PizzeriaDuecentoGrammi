import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyDayAction,
  datesInRange,
  dayKind,
  monthGrid,
  setSlotForAllDays,
  upcomingSpecials,
} from "../src/lib/special-dates.ts";

const base = {
  workingDays: [0, 1, 3, 4, 5, 6], // martedì di riposo
  holidays: [] as string[],
  specialOpenings: [] as string[],
};

test("monthGrid: dicembre 2026 parte di martedì, settimana da lunedì", () => {
  const cells = monthGrid("2026-12");
  assert.equal(cells[0], null);
  assert.equal(cells[1], "2026-12-01");
  assert.equal(cells.filter(Boolean).length, 31);
  assert.equal(cells.length % 7, 0);
});

test("dayKind distingue aperto, riposo, chiuso e apertura straordinaria", () => {
  const settings = { ...base, holidays: ["2026-12-18"], specialOpenings: ["2026-12-15"] };
  assert.equal(dayKind("2026-12-17", settings), "open");
  assert.equal(dayKind("2026-12-22", settings), "rest");
  assert.equal(dayKind("2026-12-18", settings), "closed");
  assert.equal(dayKind("2026-12-15", settings), "extra");
});

test("datesInRange: estremi compresi, anche al contrario", () => {
  assert.deepEqual(datesInRange("2026-12-30", "2027-01-02"), [
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
  ]);
  assert.deepEqual(datesInRange("2027-01-02", "2026-12-31"), [
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
  ]);
});

test("applyDayAction: chiudere più giorni toglie le aperture straordinarie in quei giorni", () => {
  const settings = { ...base, holidays: ["2026-12-20"], specialOpenings: ["2026-12-22"] };
  const next = applyDayAction(settings, ["2026-12-21", "2026-12-22"], "close");
  assert.deepEqual(next.holidays, ["2026-12-20", "2026-12-21", "2026-12-22"]);
  assert.deepEqual(next.specialOpenings, []);
});

test("applyDayAction: riaprire e aprire in via straordinaria", () => {
  const settings = { ...base, holidays: ["2026-12-20", "2026-12-21"] };
  assert.deepEqual(applyDayAction(settings, ["2026-12-20"], "reopen").holidays, ["2026-12-21"]);
  const extra = applyDayAction(settings, ["2026-12-22"], "open-extra");
  assert.deepEqual(extra.specialOpenings, ["2026-12-22"]);
  assert.deepEqual(applyDayAction(extra, ["2026-12-22"], "remove-extra").specialOpenings, []);
});

test("upcomingSpecials: ferie raggruppate, passate escluse, in ordine", () => {
  const settings = {
    ...base,
    holidays: ["2026-12-01", "2026-12-24", "2026-12-25", "2026-12-26", "2027-01-06"],
    specialOpenings: ["2026-12-29"],
  };
  assert.deepEqual(upcomingSpecials(settings, "2026-12-08"), [
    { kind: "closed", start: "2026-12-24", end: "2026-12-26", days: 3 },
    { kind: "extra", start: "2026-12-29", end: "2026-12-29", days: 1 },
    { kind: "closed", start: "2027-01-06", end: "2027-01-06", days: 1 },
  ]);
});

test("setSlotForAllDays chiude e riapre un orario in tutti i giorni indicati", () => {
  const slots = { "1": ["19:00"], "3": [] as string[] };
  const closed = setSlotForAllDays(slots, "20:00", false, [1, 3]);
  assert.deepEqual(closed, { "1": ["19:00", "20:00"], "3": ["20:00"] });
  const reopened = setSlotForAllDays(closed, "19:00", true, [1, 3]);
  assert.deepEqual(reopened, { "1": ["20:00"], "3": ["20:00"] });
});
