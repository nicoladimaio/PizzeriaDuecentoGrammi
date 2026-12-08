// Scelta di giorno e ora nelle finestre del pannello (nuova prenotazione,
// proponi un altro orario). Niente import a runtime oltre a file puri: gira
// anche sotto `node --test`.

import { ACTIVE_RESERVATION_STATUSES } from "./reservation-limits.ts";
import { addDaysToDateKey, getWeekdayOfDateKey } from "./rome-time.ts";

const WEEKDAYS = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
const MONTHS = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

export type QuickDay = { date: string; label: string; sub: string };

/** Le etichette di un giorno: "Oggi"/"mar 8", "Domani"/"mer 9", "Gio"/"10 dic". */
export const dayChip = (date: string, today: string): QuickDay => {
  const day = Number(date.slice(8));
  const weekday = WEEKDAYS[getWeekdayOfDateKey(date)];
  if (date === today) return { date, label: "Oggi", sub: `${weekday} ${day}` };
  if (date === addDaysToDateKey(today, 1)) return { date, label: "Domani", sub: `${weekday} ${day}` };
  return {
    date,
    label: `${weekday[0].toUpperCase()}${weekday.slice(1)}`,
    sub: `${day} ${MONTHS[Number(date.slice(5, 7)) - 1]}`,
  };
};

/** I prossimi `count` giorni a partire da oggi, da toccare al volo. */
export const quickDays = (today: string, count: number): QuickDay[] =>
  Array.from({ length: count }, (_, index) => dayChip(addDaysToDateKey(today, index), today));

type SeatRow = { date: string; time: string; guests: number; status: string };

/** Posti già occupati in una fascia (solo prenotazioni attive). */
export const seatsTaken = (rows: readonly SeatRow[], date: string, time: string): number =>
  rows.reduce(
    (sum, row) =>
      row.date === date && row.time === time && ACTIVE_RESERVATION_STATUSES.has(row.status)
        ? sum + (Number.isFinite(row.guests) ? row.guests : 0)
        : sum,
    0,
  );
