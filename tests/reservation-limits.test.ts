import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ACTIVE_RESERVATIONS_PER_EMAIL,
  hasTooManyActiveReservations,
} from "../src/lib/reservation-limits.ts";

const TODAY = "2026-12-07";

test("il limite è 3 prenotazioni attive per email", () => {
  assert.equal(MAX_ACTIVE_RESERVATIONS_PER_EMAIL, 3);
});

test("con 3 prenotazioni attive future la quarta è rifiutata", () => {
  const rows = [
    { date: "2026-12-07", status: "pending" },
    { date: "2026-12-10", status: "confirmed" },
    { date: "2026-12-20", status: "proposed" },
  ];
  assert.equal(hasTooManyActiveReservations(rows, TODAY), true);
});

test("con 2 prenotazioni attive si può prenotare", () => {
  const rows = [
    { date: "2026-12-08", status: "pending" },
    { date: "2026-12-09", status: "confirmed" },
  ];
  assert.equal(hasTooManyActiveReservations(rows, TODAY), false);
});

test("passate, annullate e rifiutate non contano", () => {
  const rows = [
    { date: "2026-12-06", status: "confirmed" },
    { date: "2026-12-08", status: "cancelled" },
    { date: "2026-12-09", status: "rejected" },
    { date: "2026-12-10", status: "pending" },
    { date: "2026-12-11", status: "pending" },
    { date: undefined, status: "pending" },
  ];
  assert.equal(hasTooManyActiveReservations(rows, TODAY), false);
});
