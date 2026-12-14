import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import {
  buildFestiveScript,
  festiveSeasonOf,
  isFestiveDate,
  isFestiveDay,
  isFestiveReminderDate,
  needsFestiveReminder,
  pickFestiveExceptions,
} from "../src/lib/festive-season.ts";

test("il tema va dall'8 dicembre al 6 gennaio compresi", () => {
  assert.equal(isFestiveDate("2026-12-07"), false);
  assert.equal(isFestiveDate("2026-12-08"), true);
  assert.equal(isFestiveDate("2026-12-31"), true);
  assert.equal(isFestiveDate("2027-01-01"), true);
  assert.equal(isFestiveDate("2027-01-06"), true);
  assert.equal(isFestiveDate("2027-01-07"), false);
  assert.equal(isFestiveDate("2027-07-15"), false);
});

test("il promemoria parte dal 1° dicembre", () => {
  assert.equal(isFestiveReminderDate("2026-11-30"), false);
  assert.equal(isFestiveReminderDate("2026-12-01"), true);
  assert.equal(isFestiveReminderDate("2027-01-06"), true);
  assert.equal(isFestiveReminderDate("2027-01-07"), false);
});

test("la stagione è l'anno del dicembre, anche a gennaio", () => {
  assert.equal(festiveSeasonOf("2026-12-20"), "2026");
  assert.equal(festiveSeasonOf("2027-01-03"), "2026");
});

test("giorni di festa del calendario", () => {
  for (const day of ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01", "2027-01-06"]) {
    assert.equal(isFestiveDay(day), true, day);
  }
  assert.equal(isFestiveDay("2026-12-27"), false);
});

test("promemoria finché non si sceglie per la stagione in corso", () => {
  assert.equal(needsFestiveReminder("2026-12-14", null), true);
  assert.equal(
    needsFestiveReminder("2026-12-14", { season: "2025", status: "confirmed" }),
    true,
  );
  assert.equal(
    needsFestiveReminder("2026-12-14", { season: "2026", status: "dismissed" }),
    false,
  );
  assert.equal(
    needsFestiveReminder("2027-01-04", { season: "2026", status: "confirmed" }),
    false,
  );
  assert.equal(needsFestiveReminder("2026-11-20", null), false);
});

test("eccezioni delle feste: solo se confermate, da oggi e nella finestra", () => {
  const holidays = ["2026-12-10", "2026-12-25", "2027-01-01", "2027-01-20"];
  const extra = ["2026-12-29"];
  const confirmed = { season: "2026", status: "confirmed" as const };

  assert.deepEqual(pickFestiveExceptions("2026-12-14", null, holidays, extra), []);
  assert.deepEqual(
    pickFestiveExceptions(
      "2026-12-14",
      { season: "2026", status: "dismissed" },
      holidays,
      extra,
    ),
    [],
  );
  assert.deepEqual(
    pickFestiveExceptions("2026-12-14", { season: "2025", status: "confirmed" }, holidays, extra),
    [],
  );
  assert.deepEqual(pickFestiveExceptions("2026-12-14", confirmed, holidays, extra), [
    { date: "2026-12-25", kind: "closed" },
    { date: "2026-12-29", kind: "extra" },
    { date: "2027-01-01", kind: "closed" },
  ]);
  // Le date passate spariscono; dopo il 6 gennaio niente.
  assert.deepEqual(pickFestiveExceptions("2026-12-30", confirmed, holidays, extra), [
    { date: "2027-01-01", kind: "closed" },
  ]);
  assert.deepEqual(pickFestiveExceptions("2027-01-07", confirmed, holidays, extra), []);
});

const runScript = (iso: string, path: string, search = "", allowOverride = false) => {
  const attrs: Record<string, string> = {};
  const session = new Map<string, string>();
  const RealDate = Date;
  runInNewContext(buildFestiveScript(allowOverride), {
    Intl,
    URLSearchParams,
    Date: class extends RealDate {
      constructor() {
        super(iso);
      }
    },
    location: { pathname: path, search },
    sessionStorage: {
      getItem: (k: string) => session.get(k) ?? null,
      setItem: (k: string, v: string) => session.set(k, v),
    },
    document: {
      documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) },
    },
  });
  return "data-festive" in attrs;
};

test("lo script accende il tema in ora italiana e mai nel pannello", () => {
  // 7 dicembre alle 23:30 UTC = 8 dicembre a Roma.
  assert.equal(runScript("2026-12-07T23:30:00Z", "/"), true);
  assert.equal(runScript("2026-12-07T12:00:00Z", "/"), false);
  assert.equal(runScript("2027-01-06T20:00:00Z", "/en/menu"), true);
  assert.equal(runScript("2027-01-06T23:30:00Z", "/"), false);
  assert.equal(runScript("2026-12-14T12:00:00Z", "/riservato/dashboard"), false);
});

test("in sviluppo ?festa= forza il tema, in produzione no", () => {
  assert.equal(runScript("2026-07-01T12:00:00Z", "/", "?festa=1", true), true);
  assert.equal(runScript("2026-12-14T12:00:00Z", "/", "?festa=0", true), false);
  assert.equal(runScript("2026-07-01T12:00:00Z", "/", "?festa=1", false), false);
});
