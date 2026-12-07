// Limite di prenotazioni attive per la stessa email: impedisce di usare il
// modulo per mandare a raffica email di riepilogo a indirizzi altrui.
// Niente import a runtime: il file gira anche sotto `node --test`.

export const ACTIVE_RESERVATION_STATUSES = new Set([
  "pending",
  "confirmed",
  "proposed",
]);

export const MAX_ACTIVE_RESERVATIONS_PER_EMAIL = 3;

/** Vero se l'email ha già il massimo di prenotazioni attive da oggi in poi. */
export const hasTooManyActiveReservations = (
  reservations: Array<{ date?: unknown; status?: unknown }>,
  todayKey: string,
): boolean =>
  reservations.filter(
    (reservation) =>
      typeof reservation.date === "string" &&
      reservation.date >= todayKey &&
      typeof reservation.status === "string" &&
      ACTIVE_RESERVATION_STATUSES.has(reservation.status),
  ).length >= MAX_ACTIVE_RESERVATIONS_PER_EMAIL;
