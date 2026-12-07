import type { ReservationStatus } from "../types/reservation.ts";

// Numeri e liste della home dell'area riservata, calcolati dalle prenotazioni.

export type HomeReservation = {
  code: string;
  customerName: string;
  date: string;
  time: string;
  guests: number;
  status: ReservationStatus;
  notes?: string;
};

export type HomeSummary = {
  pending: HomeReservation[];
  attentionCount: number;
  tonight: { time: string; names: string[]; guests: number }[];
  guestsTonight: number;
  firstTable: { time: string; name: string } | null;
};

const byDateTime = (a: HomeReservation, b: HomeReservation) =>
  a.date.localeCompare(b.date) || a.time.localeCompare(b.time);

export const summarizeHome = (
  rows: HomeReservation[],
  today: string,
): HomeSummary => {
  const pending = rows
    .filter(
      (r) => (r.status === "pending" || r.status === "proposed") && r.date >= today,
    )
    .sort(byDateTime);

  const confirmedToday = rows
    .filter((r) => r.status === "confirmed" && r.date === today)
    .sort(byDateTime);

  const tonight: HomeSummary["tonight"] = [];
  for (const r of confirmedToday) {
    const last = tonight[tonight.length - 1];
    if (last && last.time === r.time) {
      last.names.push(r.customerName);
      last.guests += r.guests;
    } else {
      tonight.push({ time: r.time, names: [r.customerName], guests: r.guests });
    }
  }

  const first = confirmedToday[0];
  return {
    pending,
    attentionCount: pending.length,
    tonight,
    guestsTonight: confirmedToday.reduce((sum, r) => sum + r.guests, 0),
    firstTable: first ? { time: first.time, name: first.customerName } : null,
  };
};
