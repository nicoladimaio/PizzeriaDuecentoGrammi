import { useState, type Dispatch, type SetStateAction } from "react";
import { todayKey } from "@/components/admin-reservations/dates";
import type { ManualReservationForm } from "@/components/admin-reservations/types";
import { AdminUiIcon } from "@/components/admin-ui-icon";
import { dayChip, quickDays } from "@/lib/booking-picker";

type ManualReservationModalProps = {
  manualReservationError: string | null;
  manualReservationForm: ManualReservationForm;
  manualReservationMaxDate: string;
  manualReservationSaving: boolean;
  manualTimeOptions: string[];
  /** Posti già occupati in quella fascia (prenotazioni attive). */
  seatsTakenAt: (date: string, time: string) => number;
  capacityPerSlot: number;
  setManualReservationForm: Dispatch<SetStateAction<ManualReservationForm>>;
  setShowManualReservationModal: Dispatch<SetStateAction<boolean>>;
  submitManualReservation: () => Promise<void>;
};

const MAX_GUESTS = 20;
const QUICK_DAYS = 7;

/**
 * Nuova prenotazione presa al telefono: prima quando e quanti (quello che
 * chiede il cliente), poi nome e telefono. Gli orari pieni sono barrati.
 */
export function ManualReservationModal({
  manualReservationError,
  manualReservationForm: form,
  manualReservationMaxDate,
  manualReservationSaving: saving,
  manualTimeOptions,
  seatsTakenAt,
  capacityPerSlot,
  setManualReservationForm: setForm,
  setShowManualReservationModal,
  submitManualReservation,
}: ManualReservationModalProps) {
  const today = todayKey();
  const [showNotes, setShowNotes] = useState(form.notes.trim() !== "");
  const [pickingDate, setPickingDate] = useState(false);
  const guests = Math.max(1, Number(form.guests) || 1);

  const days = quickDays(today, QUICK_DAYS);
  if (form.date && !days.some((day) => day.date === form.date)) {
    days.push(dayChip(form.date, today));
  }

  const set = <K extends keyof ManualReservationForm>(key: K, value: ManualReservationForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const isFull = (time: string) => seatsTakenAt(form.date, time) + guests > capacityPerSlot;
  const close = () => setShowManualReservationModal(false);
  const canSave = form.customerName.trim() !== "" && Boolean(form.time) && !isFull(form.time);

  return (
    <div className="admin-modal-backdrop admin-form-sheet-backdrop" role="dialog" aria-modal="true" aria-label="Nuova prenotazione">
      <div className="admin-modal admin-form-sheet">
        <div className="admin-form-sheet-head">
          <h3>Nuova prenotazione</h3>
          <button
            type="button"
            className="admin-ghost-icon"
            aria-label="Chiudi"
            onClick={close}
            disabled={saving}
          >
            <AdminUiIcon name="close" />
          </button>
        </div>

        <div className="admin-form-sheet-body">
          <p className="admin-pick-label">Quando</p>
          <div className="admin-chip-row" role="group" aria-label="Giorno">
            {days.map((day) => (
              <button
                key={day.date}
                type="button"
                className="admin-pick-chip"
                aria-pressed={form.date === day.date}
                onClick={() => {
                  set("date", day.date);
                  setPickingDate(false);
                }}
              >
                {day.label}
                <small>{day.sub}</small>
              </button>
            ))}
            <button
              type="button"
              className="admin-pick-chip"
              aria-pressed={pickingDate}
              onClick={() => setPickingDate(true)}
            >
              <AdminUiIcon name="calendar" />
              <small>Altra data</small>
            </button>
          </div>
          {pickingDate ? (
            <input
              className="admin-pick-date"
              type="date"
              aria-label="Scegli la data"
              value={form.date}
              min={today}
              max={manualReservationMaxDate}
              onChange={(event) => {
                if (event.target.value) set("date", event.target.value);
              }}
            />
          ) : null}

          <p className="admin-pick-label">Che ora</p>
          <div className="admin-time-grid" role="group" aria-label="Orario">
            {manualTimeOptions.map((time) => {
              const full = isFull(time);
              return (
                <button
                  key={time}
                  type="button"
                  className={`admin-pick-chip${full ? " is-full" : ""}`}
                  aria-pressed={form.time === time}
                  aria-label={full ? `${time}: pieno` : time}
                  disabled={full}
                  onClick={() => set("time", time)}
                >
                  {time}
                </button>
              );
            })}
          </div>

          <p className="admin-pick-label">Quante persone</p>
          <div className="admin-stepper">
            <button
              type="button"
              aria-label="Una persona in meno"
              disabled={guests <= 1}
              onClick={() => set("guests", String(guests - 1))}
            >
              −
            </button>
            <output aria-live="polite">{guests}</output>
            <button
              type="button"
              aria-label="Una persona in più"
              disabled={guests >= MAX_GUESTS}
              onClick={() => set("guests", String(guests + 1))}
            >
              +
            </button>
          </div>

          <label className="admin-pick-field">
            <span className="admin-pick-label">Nome</span>
            <input
              value={form.customerName}
              autoComplete="off"
              onChange={(event) => set("customerName", event.target.value)}
            />
          </label>

          <label className="admin-pick-field">
            <span className="admin-pick-label">Telefono</span>
            <input
              type="tel"
              inputMode="tel"
              placeholder="facoltativo"
              value={form.phone}
              onChange={(event) => set("phone", event.target.value)}
            />
          </label>

          {showNotes ? (
            <label className="admin-pick-field">
              <span className="admin-pick-label">Nota</span>
              <textarea
                rows={2}
                maxLength={300}
                value={form.notes}
                onChange={(event) => set("notes", event.target.value)}
              />
            </label>
          ) : (
            <button type="button" className="admin-link-btn admin-pick-more" onClick={() => setShowNotes(true)}>
              + Aggiungi una nota
            </button>
          )}

          {manualReservationError ? <p className="error-text">{manualReservationError}</p> : null}
        </div>

        <div className="admin-form-sheet-foot">
          <button
            type="button"
            className="btn-primary"
            onClick={() => void submitManualReservation()}
            disabled={saving || !canSave}
          >
            {saving ? "Salvataggio..." : "Aggiungi prenotazione"}
          </button>
        </div>
      </div>
    </div>
  );
}
