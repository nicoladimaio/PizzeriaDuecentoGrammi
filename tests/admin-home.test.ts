import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeHome, type HomeReservation } from "../src/lib/admin-home.ts";

const row = (over: Partial<HomeReservation>): HomeReservation => ({
  code: "C",
  customerName: "Nome",
  date: "2026-12-07",
  time: "20:00",
  guests: 2,
  status: "pending",
  ...over,
});

test("summarizeHome: da gestire = nuove e proposte da oggi in poi, in ordine", () => {
  const summary = summarizeHome(
    [
      row({ code: "a", date: "2026-12-08", time: "19:30", status: "pending" }),
      row({ code: "b", date: "2026-12-07", time: "21:00", status: "proposed" }),
      row({ code: "c", date: "2026-12-06", time: "20:00", status: "pending" }),
      row({ code: "d", date: "2026-12-07", time: "19:00", status: "pending" }),
      row({ code: "e", date: "2026-12-07", time: "19:00", status: "confirmed" }),
      row({ code: "f", date: "2026-12-07", time: "19:00", status: "rejected" }),
    ],
    "2026-12-07",
  );
  assert.deepEqual(
    summary.pending.map((r) => r.code),
    ["d", "b", "a"],
  );
  assert.equal(summary.attentionCount, 3);
});

test("summarizeHome: stasera raggruppa le confermate di oggi per ora", () => {
  const summary = summarizeHome(
    [
      row({ customerName: "Rossi", time: "20:30", guests: 4, status: "confirmed" }),
      row({ customerName: "Bianchi", time: "19:30", guests: 2, status: "confirmed" }),
      row({ customerName: "Verdi", time: "20:30", guests: 3, status: "confirmed" }),
      row({ customerName: "Domani", date: "2026-12-08", status: "confirmed" }),
      row({ customerName: "Nuova", time: "19:00", status: "pending" }),
    ],
    "2026-12-07",
  );
  assert.deepEqual(summary.tonight, [
    { time: "19:30", names: ["Bianchi"], guests: 2 },
    { time: "20:30", names: ["Rossi", "Verdi"], guests: 7 },
  ]);
  assert.equal(summary.guestsTonight, 9);
  assert.deepEqual(summary.firstTable, { time: "19:30", name: "Bianchi" });
});

test("summarizeHome: senza confermate oggi il primo tavolo è null", () => {
  const summary = summarizeHome([row({ status: "pending" })], "2026-12-07");
  assert.deepEqual(summary.tonight, []);
  assert.equal(summary.guestsTonight, 0);
  assert.equal(summary.firstTable, null);
});
