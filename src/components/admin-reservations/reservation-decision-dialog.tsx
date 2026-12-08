import { useState } from "react";
import { todayKey } from "@/components/admin-reservations/dates";
import type {
  ActionType,
  AdminReservationRow,
  DecisionAvailability,
  DecisionDialogMode,
  ProposalDraft,
} from "@/components/admin-reservations/types";
import { AdminUiIcon } from "@/components/admin-ui-icon";
import { formatFullDay } from "@/lib/admin-format";
import { dayChip } from "@/lib/booking-picker";
import type { ReservationDoc } from "@/types/reservation";

type ReservationDecisionDialogProps = {
  availableProposalDays: string[];
  closeDecisionDialog: () => void;
  currentProposalDate: string;
  decisionAvailability: DecisionAvailability | null;
  decisionDialogMode: DecisionDialogMode;
  decisionError: string | null;
  decisionLoading: boolean;
  drafts: Record<string, ProposalDraft>;
  onDraftChange: (code: string, key: keyof ProposalDraft, value: string) => void;
  pendingCode: string | null;
  runDecision: (row: ReservationDoc, action: ActionType) => Promise<void>;
  selectedReservation: AdminReservationRow;
  setProposalDate: (code: string, dateValue: string) => void;
};

/**
 * Rifiuto, annullamento o proposta di un altro orario. Per la proposta prima
 * giorno e ora; il messaggio al cliente è facoltativo (altrimenti parte quello
 * standard, nella sua lingua).
 */
export function ReservationDecisionDialog({
  availableProposalDays,
  closeDecisionDialog,
  currentProposalDate,
  decisionAvailability,
  decisionDialogMode: mode,
  decisionError,
  decisionLoading,
  drafts,
  onDraftChange,
  pendingCode,
  runDecision,
  selectedReservation: row,
  setProposalDate,
}: ReservationDecisionDialogProps) {
  const today = todayKey();
  const draft = drafts[row.code];
  const message = draft?.ownerResponse ?? "";
  const [showMessage, setShowMessage] = useState(message.trim() !== "");
  const busy = pendingCode === row.code;
  const proposing = mode === "proposed";
  const cancelling = mode === "rejected" && row.status === "confirmed";
  const hasEmail = Boolean(row.email?.trim());
  const proposedTime = draft?.proposedTime ?? "";
  const slots = decisionAvailability?.slotsByDate[currentProposalDate] ?? [];

  const title = proposing
    ? "Proponi un altro orario"
    : cancelling
      ? "Annullare la prenotazione?"
      : "Rifiutare la prenotazione?";

  const intro = proposing
    ? `${row.customerName} ha chiesto ${formatFullDay(row.date, today).toLowerCase()} alle ${row.time}, ${row.guests === 1 ? "1 persona" : `${row.guests} persone`}.`
    : hasEmail
      ? `${row.customerName} riceve un'email ${cancelling ? "con l'annullamento" : "con il rifiuto"}, nella sua lingua.`
      : `${row.customerName} non ha lasciato l'email: avvisalo tu per telefono.`;

  const confirmLabel = proposing
    ? currentProposalDate && proposedTime
      ? `Proponi ${dayChip(currentProposalDate, today).label.toLowerCase()} ${Number(currentProposalDate.slice(8))} alle ${proposedTime}`
      : "Scegli giorno e ora"
    : cancelling
      ? hasEmail
        ? "Annulla e avvisa il cliente"
        : "Annulla la prenotazione"
      : hasEmail
        ? "Rifiuta e avvisa il cliente"
        : "Rifiuta la prenotazione";

  return (
    <div className="admin-modal-backdrop admin-form-sheet-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="admin-modal admin-form-sheet">
        <div className="admin-form-sheet-head">
          <h3>{title}</h3>
          <button
            type="button"
            className="admin-ghost-icon"
            aria-label="Chiudi"
            onClick={closeDecisionDialog}
            disabled={busy}
          >
            <AdminUiIcon name="close" />
          </button>
        </div>

        <div className="admin-form-sheet-body">
          <p className="admin-form-sheet-intro">{intro}</p>

          {proposing ? (
            <>
              {decisionLoading ? <p className="admin-form-sheet-intro">Cerco gli orari liberi…</p> : null}

              {!decisionLoading && decisionAvailability && availableProposalDays.length === 0 ? (
                <p className="admin-form-sheet-intro">
                  Non ci sono giorni liberi da proporre con gli orari attuali.
                </p>
              ) : null}

              {!decisionLoading && availableProposalDays.length > 0 ? (
                <>
                  <p className="admin-pick-label">Che giorno</p>
                  <div className="admin-chip-row" role="group" aria-label="Giorno">
                    {availableProposalDays.map((date) => {
                      const chip = dayChip(date, today);
                      return (
                        <button
                          key={date}
                          type="button"
                          className="admin-pick-chip"
                          aria-pressed={currentProposalDate === date}
                          onClick={() => setProposalDate(row.code, date)}
                        >
                          {chip.label}
                          <small>{chip.sub}</small>
                        </button>
                      );
                    })}
                  </div>

                  <p className="admin-pick-label">Che ora</p>
                  <div className="admin-time-grid" role="group" aria-label="Orario">
                    {slots.map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        className={`admin-pick-chip${slot.available ? "" : " is-full"}`}
                        aria-pressed={proposedTime === slot.time}
                        aria-label={slot.available ? slot.time : `${slot.time}: pieno`}
                        disabled={!slot.available}
                        onClick={() => onDraftChange(row.code, "proposedTime", slot.time)}
                      >
                        {slot.time}
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </>
          ) : null}

          {showMessage ? (
            <label className="admin-pick-field">
              <span className="admin-pick-label">Messaggio al cliente</span>
              <textarea
                rows={3}
                maxLength={300}
                value={message}
                placeholder="Se lo lasci vuoto parte il messaggio standard, nella lingua del cliente."
                onChange={(event) => onDraftChange(row.code, "ownerResponse", event.target.value)}
              />
            </label>
          ) : hasEmail ? (
            <button
              type="button"
              className="admin-link-btn admin-pick-more"
              onClick={() => setShowMessage(true)}
            >
              + {proposing ? "Scrivi un messaggio al cliente" : "Aggiungi un messaggio"} (facoltativo)
            </button>
          ) : null}

          {decisionError ? <p className="error-text">{decisionError}</p> : null}
        </div>

        <div className="admin-form-sheet-foot">
          <button
            type="button"
            className={proposing ? "btn-primary" : "btn-primary admin-danger-btn"}
            disabled={busy || (proposing && (!currentProposalDate || !proposedTime))}
            onClick={() => void runDecision(row, mode)}
          >
            {busy ? "Invio..." : confirmLabel}
          </button>
          {!proposing ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={closeDecisionDialog}
              disabled={busy}
            >
              {cancelling ? "Lascia confermata" : "Non rifiutare"}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
