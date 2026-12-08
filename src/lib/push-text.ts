// Testo della notifica sul telefono per una nuova richiesta dal sito.
// Niente import a runtime oltre a file puri: gira anche sotto `node --test`.

import { formatDayLabel } from "./admin-format.ts";

type NewReservation = { customerName: string; date: string; time: string; guests: number };

/** { title: "Nuova prenotazione", body: "Rossi · domani alle 20:30 · 4 persone" } */
export const newReservationPush = (reservation: NewReservation, today: string) => {
  const day = formatDayLabel(reservation.date, today);
  const people = reservation.guests === 1 ? "1 persona" : `${reservation.guests} persone`;
  return {
    title: "Nuova prenotazione",
    body: `${reservation.customerName.trim()} · ${day.charAt(0).toLowerCase()}${day.slice(1)} alle ${reservation.time} · ${people}`,
  };
};
