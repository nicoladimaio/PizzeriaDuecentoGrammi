import { AdminRowMenu } from "@/components/admin-row-menu";
import { AdminUiIcon } from "@/components/admin-ui-icon";
import { todayKey } from "@/components/admin-reservations/dates";
import type { AdminReservationRow } from "@/components/admin-reservations/types";
import { formatDayLabel } from "@/lib/admin-format";

type OpenReservationsGroupProps = {
  highlightedCode: string | undefined;
  openRows: AdminReservationRow[];
  pendingCode: string | null;
  onAccept: (row: AdminReservationRow) => void;
  onDetails: (row: AdminReservationRow) => void;
  onReject: (row: AdminReservationRow) => void;
  onPropose: (row: AdminReservationRow) => void;
  onDelete: (row: AdminReservationRow) => void;
};

/** Prenotazioni da gestire: Accetta nella riga, il resto nel tasto ⋯. */
export function OpenReservationsGroup({
  highlightedCode,
  openRows,
  pendingCode,
  onAccept,
  onDetails,
  onReject,
  onPropose,
  onDelete,
}: OpenReservationsGroupProps) {
  if (openRows.length === 0) {
    return (
      <div className="admin-list-card">
        <p className="admin-list-empty">Nessuna richiesta da gestire.</p>
      </div>
    );
  }

  const today = todayKey();

  return (
    <div className="admin-list-card">
      <ul className="admin-list">
        {openRows.map((row) => {
          const busy = pendingCode === row.code;
          const classes = [
            "admin-list-clickable",
            highlightedCode === row.code ? "is-highlighted" : "",
            busy ? "is-busy" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <li
              key={row.id}
              className={classes}
              role="button"
              tabIndex={0}
              aria-label={`Dettagli di ${row.customerName}`}
              onClick={() => onDetails(row)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onDetails(row);
                }
              }}
            >
              <div className="admin-when">
                <b>{formatDayLabel(row.date, today)}</b>
                <small>{row.time}</small>
              </div>
              <div className="admin-list-grow">
                <span className="admin-list-title">{row.customerName}</span>
                <span className="admin-list-sub">
                  <span className="admin-guests">
                    <AdminUiIcon name="people" /> {row.guests}
                  </span>
                  {row.notes?.trim() ? ` · ${row.notes.trim()}` : null}
                </span>
                {row.status === "proposed" ? (
                  <span className="admin-list-sub admin-only-phone admin-wait-text">
                    Aspetta la risposta del cliente
                  </span>
                ) : null}
              </div>
              {row.status === "pending" ? (
                <span className="admin-pill is-new admin-hide-phone">Nuova</span>
              ) : (
                <span className="admin-pill is-wait admin-hide-phone">In attesa</span>
              )}
              <div className="admin-row-actions">
                {row.status === "pending" ? (
                  <button
                    type="button"
                    className="btn-primary admin-btn-sm"
                    disabled={Boolean(pendingCode)}
                    aria-label={`Accetta ${row.customerName}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onAccept(row);
                    }}
                  >
                    <AdminUiIcon name="check" />
                    <span>{busy ? "Invio..." : "Accetta"}</span>
                  </button>
                ) : null}
                <AdminRowMenu
                  label={`Altro su ${row.customerName}`}
                  disabled={busy}
                  items={[
                    { label: "Rifiuta…", onSelect: () => onReject(row) },
                    { label: "Proponi un altro orario…", onSelect: () => onPropose(row) },
                    { label: "Dettagli", onSelect: () => onDetails(row) },
                    { label: "Elimina", onSelect: () => onDelete(row), danger: true },
                  ]}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
