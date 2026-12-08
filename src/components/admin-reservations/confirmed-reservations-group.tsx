import type { Dispatch, SetStateAction } from "react";
import { AdminSegmented } from "@/components/admin-segmented";
import { AdminUiIcon } from "@/components/admin-ui-icon";
import type { AdminReservationRow } from "@/components/admin-reservations/types";

type ConfirmedReservationsGroupProps = {
  arrivedPendingCode: string | null;
  confirmedCalendarOpen: boolean;
  confirmedNavigationDays: { date: string; label: string; reservationsCount: number }[];
  confirmedRowsByTime: { time: string; rows: AdminReservationRow[] }[];
  confirmedSelectedDate: string;
  confirmedSelectedIndex: number;
  highlightedCurrentTimeSlot: string;
  /** "Martedì 8 dicembre" */
  dayTitle: string;
  /** "2 tavoli · 7 coperti" oppure il motivo della chiusura */
  daySummary: string;
  /** Il sito non prende prenotazioni quel giorno: "giorno di riposo" o "data speciale". */
  closedReason: string | null;
  isConfirmedSelectedPastDay: boolean;
  openConfirmedCalendarPicker: () => void;
  setConfirmedSelectedDate: Dispatch<SetStateAction<string>>;
  setSelectedCode: Dispatch<SetStateAction<string | null>>;
  toggleReservationArrived: (row: AdminReservationRow) => Promise<void>;
};

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** Prenotazioni confermate del giorno scelto, raggruppate per orario. */
export function ConfirmedReservationsGroup({
  arrivedPendingCode,
  confirmedCalendarOpen,
  confirmedNavigationDays,
  confirmedRowsByTime,
  confirmedSelectedDate,
  confirmedSelectedIndex,
  highlightedCurrentTimeSlot,
  dayTitle,
  daySummary,
  closedReason,
  isConfirmedSelectedPastDay,
  openConfirmedCalendarPicker,
  setConfirmedSelectedDate,
  setSelectedCode,
  toggleReservationArrived,
}: ConfirmedReservationsGroupProps) {
  const goTo = (index: number) => {
    const day = confirmedNavigationDays[index];
    if (day) setConfirmedSelectedDate(day.date);
  };

  return (
    <>
      <div className="admin-daybar">
        <button
          type="button"
          className="admin-day-arrow"
          aria-label="Giorno prima"
          disabled={confirmedSelectedIndex <= 0}
          onClick={() => goTo(confirmedSelectedIndex - 1)}
        >
          <AdminUiIcon name="left" />
        </button>
        <AdminSegmented
          label="Giorno"
          value={confirmedSelectedDate}
          options={confirmedNavigationDays.map((day) => ({
            value: day.date,
            label: day.label,
            count: day.reservationsCount > 0 ? day.reservationsCount : undefined,
          }))}
          onChange={setConfirmedSelectedDate}
        />
        <button
          type="button"
          className="admin-day-calendar"
          onClick={openConfirmedCalendarPicker}
          aria-pressed={confirmedCalendarOpen}
          aria-label="Scegli un giorno dal calendario"
        >
          <AdminUiIcon name="calendar" />
          <span className="admin-hide-phone">Calendario</span>
        </button>
        <button
          type="button"
          className="admin-day-arrow"
          aria-label="Giorno dopo"
          disabled={confirmedSelectedIndex >= confirmedNavigationDays.length - 1}
          onClick={() => goTo(confirmedSelectedIndex + 1)}
        >
          <AdminUiIcon name="right" />
        </button>
      </div>

      <div className="admin-dayhead">
        <strong>{dayTitle}</strong>
        <span>{daySummary}</span>
      </div>

      <div className="admin-list-card">
        {confirmedRowsByTime.length === 0 ? (
          closedReason ? (
            <div className="admin-list-empty is-closed-day">
              <strong>Siamo chiusi ({closedReason}).</strong>
              <span> Il sito non accetta prenotazioni per questo giorno.</span>
            </div>
          ) : (
            <div className="admin-list-empty">
              <strong>
                {isConfirmedSelectedPastDay
                  ? "Nessuna prenotazione registrata in questo giorno."
                  : "Nessuna prenotazione per questo giorno."}
              </strong>
              <span>
                {isConfirmedSelectedPastDay
                  ? " Questo giorno si può solo consultare."
                  : " Puoi aggiungerne una con «Nuova»."}
              </span>
            </div>
          )
        ) : (
          confirmedRowsByTime.map((group) => {
            const guests = group.rows.reduce(
              (sum, row) => sum + (Number.isFinite(row.guests) ? row.guests : 0),
              0,
            );
            return (
              <section
                key={group.time}
                className={
                  highlightedCurrentTimeSlot === group.time
                    ? "admin-slot-group is-current"
                    : "admin-slot-group"
                }
              >
                <div className="admin-slot-head">
                  <span>{group.time}</span>
                  <span>{guests === 1 ? "1 coperto" : `${guests} coperti`}</span>
                </div>
                <ul className="admin-list">
                  {group.rows.map((row) => (
                    <li
                      key={row.id}
                      className={
                        row.arrived
                          ? "admin-list-clickable is-arrived"
                          : "admin-list-clickable"
                      }
                      role="button"
                      tabIndex={0}
                      aria-label={`Dettagli di ${row.customerName}`}
                      onClick={() => setSelectedCode(row.code)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedCode(row.code);
                        }
                      }}
                    >
                      <div className="admin-list-grow">
                        <span className="admin-list-title">{row.customerName}</span>
                        <span className="admin-list-sub">
                          <span className="admin-guests">
                            <AdminUiIcon name="people" /> {row.guests}
                          </span>
                          {row.notes?.trim() ? ` · ${row.notes.trim()}` : null}
                        </span>
                      </div>
                      <div className="admin-row-actions">
                        {row.phone?.trim() ? (
                          <a
                            className="admin-ghost-icon"
                            href={telHref(row.phone)}
                            aria-label={`Chiama ${row.customerName}`}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <AdminUiIcon name="phone" />
                          </a>
                        ) : null}
                        <button
                          type="button"
                          className={row.arrived ? "admin-arrived is-on" : "admin-arrived"}
                          aria-pressed={Boolean(row.arrived)}
                          aria-label={`${row.customerName} è arrivato`}
                          title={row.arrived ? "Arrivato" : "Segna come arrivato"}
                          disabled={arrivedPendingCode === row.code}
                          onClick={(event) => {
                            event.stopPropagation();
                            void toggleReservationArrived(row);
                          }}
                        >
                          <AdminUiIcon name="check" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        )}
      </div>
    </>
  );
}
