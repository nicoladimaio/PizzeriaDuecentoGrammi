import { test } from "node:test";
import assert from "node:assert/strict";
import { newReservationPush } from "../src/lib/push-text.ts";

test("newReservationPush: chi, quando e quanti, con Oggi/Domani", () => {
  assert.deepEqual(
    newReservationPush({ customerName: "Rossi", date: "2026-12-09", time: "20:30", guests: 4 }, "2026-12-08"),
    { title: "Nuova prenotazione", body: "Rossi · domani alle 20:30 · 4 persone" },
  );
  assert.equal(
    newReservationPush({ customerName: "Bianchi", date: "2026-12-12", time: "19:00", guests: 1 }, "2026-12-08").body,
    "Bianchi · sab 12 dic alle 19:00 · 1 persona",
  );
});
