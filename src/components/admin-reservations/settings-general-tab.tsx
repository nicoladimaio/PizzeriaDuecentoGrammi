import type { Dispatch, SetStateAction } from "react";
import {
  halfHourTimeOptions,
  slotMinuteOptions,
  weekdayOptions,
} from "@/components/admin-reservations/settings";
import type { ReservationSettings } from "@/types/reservation";

type SettingsGeneralTabProps = {
  setSettings: Dispatch<SetStateAction<ReservationSettings>>;
  settings: ReservationSettings;
  toggleWorkingDay: (day: number) => void;
};

const WEEKDAY_NAMES: Record<number, string> = {
  0: "Domenica",
  1: "Lunedì",
  2: "Martedì",
  3: "Mercoledì",
  4: "Giovedì",
  5: "Venerdì",
  6: "Sabato",
};

const CAPACITY_MIN = 1;
const CAPACITY_MAX = 500;
const CAPACITY_STEP = 5;

const clampCapacity = (value: number) =>
  Math.min(CAPACITY_MAX, Math.max(CAPACITY_MIN, Math.round(value)));

/** Impostazioni › Orari: servizio, capienza e giorni di apertura, a righe. */
export function SettingsGeneralTab({
  setSettings,
  settings,
  toggleWorkingDay,
}: SettingsGeneralTabProps) {
  const setCapacity = (value: number) =>
    setSettings((prev) => ({ ...prev, capacityPerSlot: clampCapacity(value) }));

  return (
    <div className="admin-set-groups">
      <section className="admin-set-group">
        <h3>Servizio</h3>
        <ul className="admin-list admin-list-card">
          <li>
            <label className="admin-list-grow" htmlFor="admin-set-open">
              Apertura
            </label>
            <select
              id="admin-set-open"
              className="admin-set-select"
              value={settings.openTime}
              onChange={(event) =>
                setSettings((prev) => ({ ...prev, openTime: event.target.value }))
              }
            >
              {halfHourTimeOptions.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </li>
          <li>
            <label className="admin-list-grow" htmlFor="admin-set-close">
              Chiusura
            </label>
            <select
              id="admin-set-close"
              className="admin-set-select"
              value={settings.closeTime}
              onChange={(event) =>
                setSettings((prev) => ({ ...prev, closeTime: event.target.value }))
              }
            >
              {halfHourTimeOptions.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </li>
          <li>
            <label className="admin-list-grow" htmlFor="admin-set-slot">
              Un turno ogni
            </label>
            <select
              id="admin-set-slot"
              className="admin-set-select"
              value={settings.slotMinutes}
              onChange={(event) =>
                setSettings((prev) => ({
                  ...prev,
                  slotMinutes: Number(event.target.value) === 15 ? 15 : 30,
                }))
              }
            >
              {slotMinuteOptions.map((option) => (
                <option key={option} value={option}>
                  {option} minuti
                </option>
              ))}
            </select>
          </li>
        </ul>
      </section>

      <section className="admin-set-group">
        <h3>Capienza</h3>
        <ul className="admin-list admin-list-card">
          <li>
            <label className="admin-list-grow" htmlFor="admin-set-capacity">
              Coperti per fascia oraria
            </label>
            <span className="admin-stepper">
              <button
                type="button"
                aria-label="Meno coperti"
                disabled={settings.capacityPerSlot <= CAPACITY_MIN}
                onClick={() => setCapacity(settings.capacityPerSlot - CAPACITY_STEP)}
              >
                −
              </button>
              <input
                id="admin-set-capacity"
                type="number"
                inputMode="numeric"
                min={CAPACITY_MIN}
                max={CAPACITY_MAX}
                value={settings.capacityPerSlot}
                onChange={(event) => {
                  const parsed = Number(event.target.value);
                  if (!Number.isFinite(parsed) || parsed < CAPACITY_MIN) return;
                  setCapacity(parsed);
                }}
              />
              <button
                type="button"
                aria-label="Più coperti"
                disabled={settings.capacityPerSlot >= CAPACITY_MAX}
                onClick={() => setCapacity(settings.capacityPerSlot + CAPACITY_STEP)}
              >
                +
              </button>
            </span>
          </li>
        </ul>
      </section>

      <section className="admin-set-group">
        <h3>Giorni di apertura</h3>
        <div className="admin-list-card admin-days">
          {weekdayOptions.map((day) => {
            const name = WEEKDAY_NAMES[day.key] ?? day.label;
            return (
              <button
                key={day.key}
                type="button"
                className="admin-day"
                aria-pressed={settings.workingDays.includes(day.key)}
                aria-label={name}
                title={name}
                onClick={() => toggleWorkingDay(day.key)}
              >
                {name[0]}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
