"use client";

import { useState } from "react";
import { AdminSheet, type AdminSheetAction } from "@/components/admin-sheet";
import { AdminUiIcon } from "@/components/admin-ui-icon";
import { monthLabel, shiftMonth, todayKey } from "@/components/admin-reservations/dates";
import {
  datesInRange,
  dayKind,
  monthGrid,
  upcomingSpecials,
  type DayAction,
  type SpecialPeriod,
} from "@/lib/special-dates";
import type { ReservationSettings } from "@/types/reservation";

type SettingsExceptionsTabProps = {
  settings: ReservationSettings;
  /** Prenotazioni ancora valide per giorno. */
  reservationsByDate: Map<string, number>;
  applySpecialDays: (dates: string[], action: DayAction, note: string) => void;
  /** Apre Prenotazioni su quel giorno (assente se l'utente non vede le prenotazioni). */
  onOpenDay?: (date: string) => void;
};

const WEEKDAYS = ["L", "M", "M", "G", "V", "S", "D"];

/** La parola sotto il numero, per non dover ricordare i colori. */
const KIND_WORD: Record<string, string> = {
  rest: "riposo",
  closed: "chiuso",
  extra: "aperto",
};

const toDate = (key: string) => new Date(`${key}T12:00:00Z`);

/** "venerdì 18 dicembre" */
const longDay = (key: string) =>
  toDate(key).toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

/** "18 dic" */
const shortDay = (key: string) =>
  toDate(key).toLocaleDateString("it-IT", { day: "numeric", month: "short", timeZone: "UTC" });

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** "dal 24 dic al 6 gen" oppure "il 18 dic" */
const spanText = (dates: string[]) =>
  dates.length === 1
    ? `il ${shortDay(dates[0])}`
    : `dal ${shortDay(dates[0])} al ${shortDay(dates[dates.length - 1])}`;

const periodLabel = (period: SpecialPeriod) =>
  period.days === 1
    ? capitalize(longDay(period.start))
    : `${shortDay(period.start)} – ${shortDay(period.end)}`;

const reservationsText = (count: number, many: boolean) =>
  count === 0
    ? ""
    : `${count === 1 ? "C'è 1 prenotazione" : `Ci sono ${count} prenotazioni`} ${many ? "in questi giorni" : "quel giorno"}: resta${count === 1 ? "" : "no"} valid${count === 1 ? "a" : "e"}, avvisa i clienti.`;

/**
 * Impostazioni › Date speciali: il calendario del mese nella pagina.
 * Tocchi un giorno e scegli cosa fare; «Chiudi più giorni» per le ferie.
 * Ogni scelta si salva da sola.
 */
export function SettingsExceptionsTab({
  settings,
  reservationsByDate,
  applySpecialDays,
  onOpenDay,
}: SettingsExceptionsTabProps) {
  const today = todayKey();
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  /** Ferie: null = no; "" = aspetta il primo giorno; data = aspetta l'ultimo. */
  const [rangeStart, setRangeStart] = useState<string | null>(null);
  const [rangeToConfirm, setRangeToConfirm] = useState<string[] | null>(null);

  const countIn = (dates: string[]) =>
    dates.reduce((sum, day) => sum + (reservationsByDate.get(day) ?? 0), 0);

  const onDayTap = (day: string) => {
    if (rangeStart === null) {
      setSelectedDay(day);
    } else if (rangeStart === "") {
      setRangeStart(day);
    } else {
      setRangeToConfirm(datesInRange(rangeStart, day));
      setRangeStart(null);
    }
  };

  const dayActions = (day: string): { status: string; actions: AdminSheetAction[] } => {
    const label = longDay(day);
    switch (dayKind(day, settings)) {
      case "closed":
        return {
          status: "Chiuso",
          actions: [
            {
              label: "Riapri questo giorno",
              tone: "primary",
              onSelect: () => applySpecialDays([day], "reopen", `Riaperto ${label}`),
            },
          ],
        };
      case "extra":
        return {
          status: "Aperto in via straordinaria",
          actions: [
            {
              label: "Torna giorno di riposo",
              tone: "danger",
              onSelect: () =>
                applySpecialDays([day], "remove-extra", `${capitalize(label)} torna di riposo`),
            },
          ],
        };
      case "rest":
        return {
          status: "Giorno di riposo",
          actions: [
            {
              label: "Apri in via straordinaria",
              tone: "primary",
              onSelect: () =>
                applySpecialDays([day], "open-extra", `Aperto in via straordinaria ${label}`),
            },
          ],
        };
      default:
        return {
          status: "Aperto",
          actions: [
            {
              label: "Chiudi questo giorno",
              tone: "danger",
              onSelect: () => applySpecialDays([day], "close", `Chiuso ${label}`),
            },
          ],
        };
    }
  };

  const specials = upcomingSpecials(settings, today);
  const selected = selectedDay ? dayActions(selectedDay) : null;
  const selectedActions: AdminSheetAction[] =
    selectedDay && selected
      ? [
          ...selected.actions,
          ...(onOpenDay && countIn([selectedDay]) > 0
            ? [
                {
                  label: "Vedi le prenotazioni di quel giorno",
                  tone: "plain" as const,
                  onSelect: () => onOpenDay(selectedDay),
                },
              ]
            : []),
        ]
      : [];

  return (
    <div className="admin-set-groups">
      <div className="admin-cal-card">
        <div className="admin-cal-head">
          <button
            type="button"
            className="admin-cal-nav"
            aria-label="Mese precedente"
            disabled={month <= thisMonth}
            onClick={() => setMonth((value) => shiftMonth(value, -1))}
          >
            ‹
          </button>
          <strong>{capitalize(monthLabel(month))}</strong>
          <button
            type="button"
            className="admin-cal-nav"
            aria-label="Mese successivo"
            onClick={() => setMonth((value) => shiftMonth(value, 1))}
          >
            ›
          </button>
        </div>

        {rangeStart !== null ? (
          <div className="admin-cal-banner" role="status">
            <span>
              {rangeStart === ""
                ? "Tocca il primo giorno di chiusura"
                : `Dal ${shortDay(rangeStart)}: ora tocca l'ultimo giorno`}
            </span>
            <button type="button" onClick={() => setRangeStart(null)}>
              Annulla
            </button>
          </div>
        ) : null}

        <div className="admin-cal-grid" role="grid" aria-label={monthLabel(month)}>
          {WEEKDAYS.map((label, index) => (
            <span key={`h-${index}`} className="admin-cal-weekday" aria-hidden>
              {label}
            </span>
          ))}
          {monthGrid(month).map((day, index) => {
            if (!day) return <span key={`e-${index}`} />;
            const kind = dayKind(day, settings);
            const past = day < today;
            const booked = (reservationsByDate.get(day) ?? 0) > 0;
            const classes = [
              "admin-cal-day",
              past ? "is-past" : `is-${kind}`,
              day === today ? "is-today" : "",
              day === rangeStart ? "is-picked" : "",
              booked ? "is-booked" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                key={day}
                type="button"
                className={classes}
                disabled={past}
                aria-label={`${longDay(day)}: ${dayActions(day).status.toLowerCase()}`}
                onClick={() => onDayTap(day)}
              >
                {Number(day.slice(8))}
                {!past && KIND_WORD[kind] ? <small>{KIND_WORD[kind]}</small> : null}
              </button>
            );
          })}
        </div>

        <ul className="admin-cal-legend">
          <li>
            <i className="admin-cal-day is-open" aria-hidden /> aperto come sempre
          </li>
          <li>
            <i className="admin-cal-day is-rest" aria-hidden /> riposo settimanale
          </li>
          <li>
            <i className="admin-cal-day is-closed" aria-hidden /> chiuso
          </li>
          <li>
            <i className="admin-cal-day is-extra" aria-hidden /> aperto in via straordinaria
          </li>
        </ul>
      </div>

      {rangeStart === null ? (
        <button
          type="button"
          className="btn-secondary admin-cal-range-btn"
          onClick={() => {
            setSelectedDay(null);
            setRangeStart("");
          }}
        >
          Chiudi più giorni (ferie)
        </button>
      ) : null}

      <section className="admin-set-group">
        <div className="admin-set-group-head">
          <h3>Prossime date speciali</h3>
        </div>
        <ul className="admin-list admin-list-card">
          {specials.length === 0 ? (
            <li>
              <span className="admin-list-sub">
                Nessuna. Tocca un giorno nel calendario per chiuderlo.
              </span>
            </li>
          ) : (
            specials.map((period) => (
              <li key={`${period.kind}-${period.start}`}>
                <span className="admin-list-grow">
                  <span className="admin-list-title">{periodLabel(period)}</span>
                  <span className="admin-list-sub">
                    {period.kind === "closed"
                      ? period.days === 1
                        ? "Chiuso"
                        : `Chiuso · ${period.days} giorni`
                      : "Aperto in via straordinaria"}
                  </span>
                </span>
                <button
                  type="button"
                  className="admin-ghost-icon"
                  aria-label={`Togli ${periodLabel(period)}`}
                  onClick={() =>
                    applySpecialDays(
                      datesInRange(period.start, period.end),
                      period.kind === "closed" ? "reopen" : "remove-extra",
                      `Tolto: ${periodLabel(period)}`,
                    )
                  }
                >
                  <AdminUiIcon name="close" />
                </button>
              </li>
            ))
          )}
        </ul>
      </section>

      {selectedDay && selected ? (
        <AdminSheet
          title={capitalize(longDay(selectedDay))}
          text={
            <>
              {selected.status}
              {reservationsText(countIn([selectedDay]), false) ? (
                <>
                  <br />
                  <strong>{reservationsText(countIn([selectedDay]), false)}</strong>
                </>
              ) : null}
            </>
          }
          actions={selectedActions}
          onClose={() => setSelectedDay(null)}
        />
      ) : null}

      {rangeToConfirm ? (
        <AdminSheet
          title={`Chiudere ${spanText(rangeToConfirm)}?`}
          text={
            <>
              {rangeToConfirm.length === 1 ? "1 giorno" : `${rangeToConfirm.length} giorni`}
              {reservationsText(countIn(rangeToConfirm), true) ? (
                <>
                  <br />
                  <strong>{reservationsText(countIn(rangeToConfirm), true)}</strong>
                </>
              ) : null}
            </>
          }
          actions={[
            {
              label:
                rangeToConfirm.length === 1
                  ? "Chiudi questo giorno"
                  : `Chiudi questi ${rangeToConfirm.length} giorni`,
              tone: "danger",
              onSelect: () =>
                applySpecialDays(
                  rangeToConfirm,
                  "close",
                  `Chiuso ${spanText(rangeToConfirm)}`,
                ),
            },
          ]}
          onClose={() => setRangeToConfirm(null)}
        />
      ) : null}
    </div>
  );
}
