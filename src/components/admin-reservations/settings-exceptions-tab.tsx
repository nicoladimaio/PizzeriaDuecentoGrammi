import { AdminUiIcon } from "@/components/admin-ui-icon";
import { formatLongDate } from "@/lib/admin-format";
import type { ReservationSettings } from "@/types/reservation";

type SettingsExceptionsTabProps = {
  openCalendarPicker: (mode: "holiday" | "opening") => void;
  removeHoliday: (value: string) => void;
  removeSpecialOpening: (value: string) => void;
  settings: ReservationSettings;
};

function DateGroup({
  title,
  addLabel,
  empty,
  dates,
  onAdd,
  onRemove,
}: {
  title: string;
  addLabel: string;
  empty: string;
  dates: string[];
  onAdd: () => void;
  onRemove: (value: string) => void;
}) {
  return (
    <section className="admin-set-group">
      <div className="admin-set-group-head">
        <h3>{title}</h3>
        <button type="button" className="admin-link-btn" onClick={onAdd} aria-label={addLabel}>
          + Aggiungi
        </button>
      </div>
      <ul className="admin-list admin-list-card">
        {dates.length === 0 ? (
          <li>
            <span className="admin-list-sub">{empty}</span>
          </li>
        ) : (
          [...dates].sort().map((value) => (
            <li key={value}>
              <span className="admin-list-grow admin-list-title">{formatLongDate(value)}</span>
              <button
                type="button"
                className="admin-ghost-icon"
                aria-label={`Togli ${formatLongDate(value)}`}
                onClick={() => onRemove(value)}
              >
                <AdminUiIcon name="close" />
              </button>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}

/** Impostazioni › Date speciali: chiusure e aperture straordinarie. */
export function SettingsExceptionsTab({
  openCalendarPicker,
  removeHoliday,
  removeSpecialOpening,
  settings,
}: SettingsExceptionsTabProps) {
  return (
    <div className="admin-set-groups">
      <DateGroup
        title="Chiusure"
        addLabel="Aggiungi una chiusura"
        empty="Nessuna chiusura in programma."
        dates={settings.holidays}
        onAdd={() => openCalendarPicker("holiday")}
        onRemove={removeHoliday}
      />
      <DateGroup
        title="Aperture straordinarie"
        addLabel="Aggiungi un'apertura straordinaria"
        empty="Nessuna apertura straordinaria."
        dates={settings.specialOpenings}
        onAdd={() => openCalendarPicker("opening")}
        onRemove={removeSpecialOpening}
      />
    </div>
  );
}
