import type { Dispatch, SetStateAction } from "react";
import type {
  ActionType,
  AdminReservationRow,
  DecisionDialogMode,
} from "@/components/admin-reservations/types";
import type { ReservationDoc } from "@/types/reservation";
import { AdminUiIcon } from "@/components/admin-ui-icon";
import { todayKey } from "@/components/admin-reservations/dates";
import { formatFullDay } from "@/lib/admin-format";
import { telHref, whatsappHref } from "@/lib/phone-links";

type StatusLabel =
  | "Scaduta"
  | "Nuova"
  | "In attesa"
  | "Confermata"
  | "Annullata dal cliente"
  | "Rifiutata";

type ReservationDetailModalProps = {
  deleteReservation: (code: string) => Promise<void>;
  openDecisionDialog: (mode: DecisionDialogMode, row: ReservationDoc) => void;
  pendingCode: string | null;
  runDecision: (row: ReservationDoc, action: ActionType) => Promise<void>;
  selectedReservation: AdminReservationRow;
  setSelectedCode: Dispatch<SetStateAction<string | null>>;
  statusLabel: (row: ReservationDoc) => StatusLabel;
};

const PILL: Record<StatusLabel, string> = {
  Nuova: "is-new",
  "In attesa": "is-wait",
  Confermata: "is-ok",
  Scaduta: "is-muted",
  "Annullata dal cliente": "is-muted",
  Rifiutata: "is-muted",
};

/**
 * Dettaglio di una prenotazione: chi, quando, quanti, come contattarlo e le
 * azioni. Le date sono scritte per esteso ("Mercoledì 9 dicembre alle 19:30").
 */
export function ReservationDetailModal({
  deleteReservation,
  openDecisionDialog,
  pendingCode,
  runDecision,
  selectedReservation: row,
  setSelectedCode,
  statusLabel,
}: ReservationDetailModalProps) {
  const today = todayKey();
  const status = statusLabel(row);
  const busy = pendingCode === row.code;
  const confirmed = row.status === "confirmed";
  const whatsapp = row.phone ? whatsappHref(row.phone) : null;
  const proposal =
    row.status === "proposed" && row.proposedDate && row.proposedTime
      ? `${formatFullDay(row.proposedDate, today).toLowerCase()} alle ${row.proposedTime}`
      : null;
  const notes = row.notes?.trim();

  return (
    <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label={`Prenotazione di ${row.customerName}`}>
      <div className="admin-modal admin-detail">
        <div className="admin-modal-head">
          <div className="admin-detail-title">
            <h3>{row.customerName}</h3>
            <span className={`admin-pill ${PILL[status]}`}>{status}</span>
          </div>
          <button
            type="button"
            className="btn-secondary admin-modal-btn"
            onClick={() => setSelectedCode(null)}
          >
            Chiudi
          </button>
        </div>

        <ul className="admin-detail-facts">
          <li>
            <AdminUiIcon name="calendar" />
            <span>
              {formatFullDay(row.date, today)} alle <strong>{row.time}</strong>
            </span>
          </li>
          <li>
            <AdminUiIcon name="people" />
            <span>{row.guests === 1 ? "1 persona" : `${row.guests} persone`}</span>
          </li>
          {row.phone ? (
            <li>
              <AdminUiIcon name="phone" />
              <span>{row.phone}</span>
            </li>
          ) : null}
          {notes ? (
            <li className="admin-detail-notes">
              <AdminUiIcon name="menu" />
              <span>{notes}</span>
            </li>
          ) : null}
          {confirmed && row.arrived ? (
            <li>
              <AdminUiIcon name="check" />
              <span>Arrivato</span>
            </li>
          ) : null}
        </ul>

        {row.phone ? (
          <div className="admin-contact-row">
            <a className="btn-secondary admin-btn-sm" href={telHref(row.phone)}>
              <AdminUiIcon name="phone" />
              Chiama
            </a>
            {whatsapp ? (
              <a
                className="btn-secondary admin-btn-sm"
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                <AdminUiIcon name="chat" />
                WhatsApp
              </a>
            ) : null}
          </div>
        ) : null}

        {proposal ? (
          <p className="admin-detail-proposal">
            Hai proposto <strong>{proposal}</strong>: aspetta la risposta del cliente.
          </p>
        ) : null}

        <div className="admin-detail-actions">
          {confirmed ? (
            <button
              type="button"
              className="btn-secondary admin-decision-reject"
              disabled={busy}
              onClick={() => openDecisionDialog("rejected", row)}
            >
              Annulla prenotazione
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={() => void runDecision(row, "confirmed")}
              >
                <AdminUiIcon name="check" />
                {busy ? "Invio..." : "Accetta"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={busy}
                onClick={() => openDecisionDialog("proposed", row)}
              >
                Proponi un altro orario
              </button>
              <button
                type="button"
                className="btn-secondary admin-decision-reject"
                disabled={busy}
                onClick={() => openDecisionDialog("rejected", row)}
              >
                Rifiuta
              </button>
              <button
                type="button"
                className="admin-detail-delete"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      `Eliminare la prenotazione di ${row.customerName}? Non si può annullare.`,
                    )
                  ) {
                    void deleteReservation(row.code);
                  }
                }}
              >
                Elimina prenotazione
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
