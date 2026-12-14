import { test } from "node:test";
import assert from "node:assert/strict";
import {
  describeClosedDays,
  describeWorkingDays,
  getOpeningStatus,
  listUpcomingExceptions,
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
  assert.deepEqual(listUpcomingExceptions(hours, "2026-08-05"), [
    { start: "2026-08-11", kind: "closed", label: "11–13 ago" },
  ]);
  assert.equal(
    getOpeningStatus(hours, { dateKey: "2026-08-05", minutes: 10 * 60 })?.text,
    "Aperti stasera dalle 19:00",
  );
});

test("inglese: giorni, chiusure e stato", () => {
  assert.equal(describeWorkingDays(hours.workingDays, "en"), "Tue - Sun");
  assert.equal(describeClosedDays(hours.workingDays, "en"), "Closed on Monday");
  assert.deepEqual(listUpcomingExceptions(hours, "2026-08-05", 14, "en"), [
    { start: "2026-08-11", kind: "closed", label: "Aug 11 – 13" },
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

test("date speciali delle feste: in ordine, giorni vicini uniti, senza anno", () => {
  const feste: OpeningHours = {
    ...hours,
    workingDays: [0, 2, 3, 4, 5, 6],
    holidays: ["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"],
    // il 22 è un martedì già lavorativo: non è un'apertura in più
    specialOpenings: ["2026-12-21", "2026-12-22", "2026-12-28"],
  };
  assert.deepEqual(
    listUpcomingExceptions(feste, "2026-12-20", 14).map(
      ({ label, kind }) => `${label} ${kind}`,
    ),
    [
      "lun 21 dic open",
      "24–25 dic closed",
      "lun 28 dic open",
      "31 dic – 1 gen closed",
    ],
  );
  // Fuori dall'orizzonte di 14 giorni non compare nulla.
  assert.deepEqual(listUpcomingExceptions(feste, "2026-11-01", 14), []);
  // Una chiusura già in corso resta in elenco.
  assert.equal(
    listUpcomingExceptions(feste, "2026-12-25", 14)[0]?.label,
    "24–25 dic",
  );
});
