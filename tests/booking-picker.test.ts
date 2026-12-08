import { test } from "node:test";
import assert from "node:assert/strict";
import { quickDays, seatsTaken } from "../src/lib/booking-picker.ts";

test("quickDays: Oggi, Domani, poi il giorno della settimana", () => {
  const days = quickDays("2026-12-08", 4);
  assert.deepEqual(days, [
    { date: "2026-12-08", label: "Oggi", sub: "mar 8" },
    { date: "2026-12-09", label: "Domani", sub: "mer 9" },
    { date: "2026-12-10", label: "Gio", sub: "10 dic" },
    { date: "2026-12-11", label: "Ven", sub: "11 dic" },
  ]);
});

test("seatsTaken: conta solo le prenotazioni attive di quella fascia", () => {
  const rows = [
    { date: "2026-12-09", time: "20:00", guests: 4, status: "confirmed" },
    { date: "2026-12-09", time: "20:00", guests: 2, status: "pending" },
    { date: "2026-12-09", time: "20:00", guests: 3, status: "rejected" },
    { date: "2026-12-09", time: "20:30", guests: 5, status: "confirmed" },
    { date: "2026-12-10", time: "20:00", guests: 6, status: "confirmed" },
  ];
  assert.equal(seatsTaken(rows, "2026-12-09", "20:00"), 6);
  assert.equal(seatsTaken(rows, "2026-12-09", "21:00"), 0);
});
