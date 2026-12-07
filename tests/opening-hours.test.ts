import { test } from "node:test";
import assert from "node:assert/strict";
import {
  describeClosedDays,
  describeUpcomingExceptions,
  describeWorkingDays,
  getOpeningStatus,
  type OpeningHours,
} from "../src/lib/opening-hours.ts";

const hours: OpeningHours = {
  workingDays: [2, 3, 4, 5, 6, 0],
  openMinutes: 19 * 60,
  closeMinutes: 24 * 60 + 30,
  holidays: ["2026-08-11", "2026-08-12", "2026-08-13"],
  specialOpenings: [],
};

test("italiano invariato", () => {
  assert.equal(describeWorkingDays(hours.workingDays), "Mar - Dom");
  assert.equal(describeClosedDays(hours.workingDays), "Lunedì chiuso");
  assert.deepEqual(describeUpcomingExceptions(hours, "2026-08-05"), [
    "Chiusi dall'11 al 13 agosto",
  ]);
  assert.equal(
    getOpeningStatus(hours, { dateKey: "2026-08-05", minutes: 10 * 60 })?.text,
    "Aperti stasera dalle 19:00",
  );
});

test("inglese: giorni, chiusure e stato", () => {
  assert.equal(describeWorkingDays(hours.workingDays, "en"), "Tue - Sun");
  assert.equal(describeClosedDays(hours.workingDays, "en"), "Closed on Monday");
  assert.deepEqual(describeUpcomingExceptions(hours, "2026-08-05", 14, "en"), [
    "Closed: August 11 – 13",
  ]);
  assert.equal(
    getOpeningStatus(hours, { dateKey: "2026-08-05", minutes: 10 * 60 }, "en")?.text,
    "Open tonight from 19:00",
  );
  assert.equal(
    getOpeningStatus(hours, { dateKey: "2026-08-10", minutes: 10 * 60 }, "en")?.text,
    "Closed today",
  );
});

test("francese, spagnolo, tedesco: nomi dei giorni nella lingua", () => {
  assert.equal(describeClosedDays(hours.workingDays, "fr"), "Fermé le lundi");
  assert.equal(describeClosedDays(hours.workingDays, "es"), "Cerrado los lunes");
  assert.equal(describeClosedDays(hours.workingDays, "de"), "Montag Ruhetag");
  assert.equal(
    getOpeningStatus(hours, { dateKey: "2026-08-05", minutes: 20 * 60 }, "de")?.text,
    "Jetzt geöffnet",
  );
});
