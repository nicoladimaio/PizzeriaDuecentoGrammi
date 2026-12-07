"use client";

import { useState } from "react";
import { AdminSheet } from "@/components/admin-sheet";
import type { ReservationSettings } from "@/types/reservation";

type SettingsAvailabilityTabProps = {
  settings: ReservationSettings;
  /** Orari prenotabili (uguali per tutti i giorni). */
  slots: string[];
  /** "giorno|ora" → prenotazioni ancora valide. */
  bookedByWeekdayTime: Map<string, number>;
  toggleSlot: (weekday: number, time: string) => void;
  setSlotEverywhere: (time: string, open: boolean) => void;
};

/** Colonne da lunedì a domenica. */
const WEEK = [
  { day: 1, short: "L", name: "lunedì" },
  { day: 2, short: "M", name: "martedì" },
  { day: 3, short: "M", name: "mercoledì" },
  { day: 4, short: "G", name: "giovedì" },
  { day: 5, short: "V", name: "venerdì" },
  { day: 6, short: "S", name: "sabato" },
  { day: 0, short: "D", name: "domenica" },
];

/**
 * Impostazioni › Fasce orarie: tutta la settimana in una griglia.
 * Un quadrato apre o chiude una fascia; l'orario a sinistra la cambia in
 * tutti i giorni (con conferma). Ogni tocco si salva da solo.
 */
export function SettingsAvailabilityTab({
  settings,
  slots,
  bookedByWeekdayTime,
  toggleSlot,
  setSlotEverywhere,
}: SettingsAvailabilityTabProps) {
  const [rowToConfirm, setRowToConfirm] = useState<string | null>(null);
  const isOpenDay = (day: number) => settings.workingDays.includes(day);
  const isSlotOpen = (day: number, time: string) =>
    !(settings.weeklyDisabledSlots[String(day)] ?? []).includes(time);
  const rowAnyOpen = (time: string) =>
    WEEK.some(({ day }) => isOpenDay(day) && isSlotOpen(day, time));

  return (
    <div className="admin-set-groups">
      <p className="admin-set-intro">
        Tocca un quadrato per aprire o chiudere quella fascia. Tocca un orario per
        cambiarlo in tutti i giorni.
      </p>

      <div className="admin-slot-card">
        <table className="admin-slot-grid">
          <caption className="sr-only">Fasce orarie della settimana</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Orario</span>
              </th>
              {WEEK.map(({ day, short, name }) => (
                <th scope="col" key={day} className={isOpenDay(day) ? "" : "is-rest"}>
                  <abbr title={name}>{short}</abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slots.map((time) => (
              <tr key={time}>
                <th scope="row">
                  <button
                    type="button"
                    className="admin-slot-time"
                    onClick={() => setRowToConfirm(time)}
                    aria-label={`${time}: cambia in tutti i giorni`}
                  >
                    {time}
                  </button>
                </th>
                {WEEK.map(({ day, name }) => {
                  if (!isOpenDay(day)) {
                    return (
                      <td key={day}>
                        <span
                          className="admin-slot-cell is-rest"
                          title={`${name}: giorno di riposo`}
                        />
                      </td>
                    );
                  }
                  const open = isSlotOpen(day, time);
                  const booked = (bookedByWeekdayTime.get(`${day}|${time}`) ?? 0) > 0;
                  return (
                    <td key={day}>
                      <button
                        type="button"
                        className={`admin-slot-cell${open ? " is-open" : ""}${booked ? " is-booked" : ""}`}
                        aria-pressed={open}
                        aria-label={`${name} alle ${time}: ${open ? "prenotabile" : "chiusa"}${booked ? ", con prenotazioni" : ""}`}
                        onClick={() => toggleSlot(day, time)}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="admin-slot-legend">
          <li>
            <i className="admin-slot-cell is-open" aria-hidden /> prenotabile
          </li>
          <li>
            <i className="admin-slot-cell" aria-hidden /> chiusa
          </li>
          <li>
            <i className="admin-slot-cell is-rest" aria-hidden /> riposo
          </li>
          <li>
            <i className="admin-slot-dot" aria-hidden /> ci sono prenotazioni
          </li>
        </ul>
      </div>

      <p className="admin-set-note">
        Le prenotazioni già fatte restano valide anche se chiudi la loro fascia. I giorni
        di riposo si cambiano in Orari.
      </p>

      {rowToConfirm ? (
        <AdminSheet
          title={`Fascia delle ${rowToConfirm}`}
          text="Vale per tutti i giorni della settimana."
          onClose={() => setRowToConfirm(null)}
          actions={[
            ...(rowAnyOpen(rowToConfirm)
              ? [
                  {
                    label: `Chiudi le ${rowToConfirm} tutti i giorni`,
                    tone: "danger" as const,
                    onSelect: () => setSlotEverywhere(rowToConfirm, false),
                  },
                ]
              : []),
            {
              label: `Apri le ${rowToConfirm} tutti i giorni`,
              tone: rowAnyOpen(rowToConfirm) ? ("plain" as const) : ("primary" as const),
              onSelect: () => setSlotEverywhere(rowToConfirm, true),
            },
          ]}
        />
      ) : null}
    </div>
  );
}
