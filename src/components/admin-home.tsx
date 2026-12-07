"use client";

import { useEffect, useState } from "react";
import { AdminUiIcon } from "@/components/admin-ui-icon";
import type { SettingsTab } from "@/components/admin-reservations/types";
import { formatDayLabel } from "@/lib/admin-format";
import type { HomeReservation, HomeSummary } from "@/lib/admin-home";
import type { AdminSection } from "@/lib/admin-nav";
import { sendReservationDecision } from "@/lib/admin-reservation-decision";

/** Dove aprire una sezione quando ci si arriva da una scorciatoia della home. */
export type AdminSectionIntent = {
  action?: "new";
  view?: "open" | "confirmed";
  tab?: SettingsTab;
  highlight?: string;
};

type Toast = { id: number; message: string; tone: "ok" | "error" };

const PENDING_LIMIT = 5;
const TOAST_MS = 6000;

// Home dell'area riservata: numeri del giorno, richieste da accettare,
// tavoli di stasera e scorciatoie, ognuna visibile secondo i permessi.
export function AdminHome({
  summary,
  today,
  canReservations,
  canMenu,
  canSettings,
  capacity,
  menuOnline,
  menuHidden,
  onOpen,
  onGoToSite,
}: {
  summary: HomeSummary;
  today: string;
  canReservations: boolean;
  canMenu: boolean;
  canSettings: boolean;
  capacity: number;
  menuOnline: number;
  menuHidden: number;
  onOpen: (section: AdminSection, intent?: AdminSectionIntent) => void;
  onGoToSite: () => void;
}) {
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string, tone: Toast["tone"]) =>
    setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message, tone }));

  const accept = async (row: HomeReservation) => {
    setBusyCode(row.code);
    try {
      const { notificationError } = await sendReservationDecision({
        code: row.code,
        action: "confirmed",
      });
      showToast(
        notificationError
          ? `${row.customerName}: confermata, ma l'email non è partita. ${notificationError}`
          : `${row.customerName}: confermata, email inviata.`,
        notificationError ? "error" : "ok",
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Conferma non riuscita.", "error");
    } finally {
      setBusyCode(null);
    }
  };

  const { pending, attentionCount, tonight, guestsTonight, firstTable } = summary;

  return (
    <div className="admin-home">
      <div className={canReservations ? "admin-home-stats" : "admin-home-stats is-single"}>
        {canReservations ? (
          <>
            <div className={attentionCount > 0 ? "admin-stat is-hot" : "admin-stat"}>
              <small>
                <AdminUiIcon name="bell" /> Da gestire
              </small>
              <b>{attentionCount}</b>
              <span>{attentionCount > 0 ? "richieste in attesa" : "tutto fatto"}</span>
            </div>
            <div className="admin-stat">
              <small>
                <AdminUiIcon name="people" /> Coperti stasera
              </small>
              <b>{guestsTonight}</b>
              <span>su {capacity} per fascia</span>
            </div>
            <div className="admin-stat">
              <small>
                <AdminUiIcon name="clock" /> Primo tavolo
              </small>
              <b>{firstTable ? firstTable.time : "—"}</b>
              <span>{firstTable ? firstTable.name : "nessun tavolo oggi"}</span>
            </div>
          </>
        ) : null}
        {canMenu ? (
          <div className="admin-stat">
            <small>
              <AdminUiIcon name="menu" /> Piatti online
            </small>
            <b>{menuOnline}</b>
            <span>{menuHidden === 1 ? "1 nascosto" : `${menuHidden} nascosti`}</span>
          </div>
        ) : null}
      </div>

      <div className={canReservations ? "admin-home-cols" : "admin-home-cols is-single"}>
        {canReservations ? (
          <section className="admin-list-card" aria-labelledby="admin-home-pending">
            <div className="admin-card-head">
              <h3 id="admin-home-pending">Da gestire</h3>
              <button
                type="button"
                className="admin-link-btn"
                onClick={() => onOpen("reservations", { view: "open" })}
              >
                Vedi tutte
              </button>
            </div>
            <ul className="admin-list">
              {pending.length === 0 ? (
                <li>
                  <p className="admin-list-empty">Nessuna richiesta da gestire.</p>
                </li>
              ) : (
                pending.slice(0, PENDING_LIMIT).map((row) => {
                  const busy = busyCode === row.code;
                  return (
                    <li key={row.code} className={busy ? "is-busy" : undefined}>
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
                          {row.notes ? ` · ${row.notes}` : null}
                        </span>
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
                            onClick={() => void accept(row)}
                            disabled={Boolean(busyCode)}
                            aria-label={`Accetta ${row.customerName}`}
                          >
                            <AdminUiIcon name="check" />
                            <span className="admin-hide-phone">
                              {busy ? "Invio..." : "Accetta"}
                            </span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="admin-ghost-icon"
                          aria-label={`Altro su ${row.customerName}`}
                          disabled={busy}
                          onClick={() =>
                            onOpen("reservations", { view: "open", highlight: row.code })
                          }
                        >
                          <AdminUiIcon name="dots" />
                        </button>
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
          </section>
        ) : null}

        <div className="admin-home-side">
          {canReservations ? (
            <section className="admin-list-card" aria-labelledby="admin-home-tonight">
              <div className="admin-card-head">
                <h3 id="admin-home-tonight">Stasera</h3>
                <button
                  type="button"
                  className="admin-link-btn"
                  onClick={() => onOpen("reservations", { view: "confirmed" })}
                >
                  Apri
                </button>
              </div>
              <ul className="admin-list">
                {tonight.length === 0 ? (
                  <li>
                    <p className="admin-list-empty">Nessun tavolo confermato per stasera.</p>
                  </li>
                ) : (
                  tonight.map((slot) => (
                    <li key={slot.time}>
                      <span className="admin-time">{slot.time}</span>
                      <span className="admin-list-grow admin-list-sub">
                        {slot.names.join(", ")}
                      </span>
                      <span className="admin-guests">
                        <AdminUiIcon name="people" /> {slot.guests}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </section>
          ) : null}

          <section className="admin-list-card" aria-labelledby="admin-home-quick">
            <div className="admin-card-head">
              <h3 id="admin-home-quick">Scorciatoie</h3>
            </div>
            <div className="admin-quick">
              {canReservations ? (
                <button type="button" onClick={() => onOpen("reservations", { action: "new" })}>
                  <AdminUiIcon name="plus" />
                  Nuova prenotazione
                </button>
              ) : null}
              {canSettings ? (
                <button type="button" onClick={() => onOpen("settings", { tab: "exceptions" })}>
                  <AdminUiIcon name="calendar" />
                  Chiudi un giorno
                </button>
              ) : null}
              {canMenu ? (
                <button type="button" onClick={() => onOpen("menu")}>
                  <AdminUiIcon name="menu" />
                  Nascondi un piatto
                </button>
              ) : null}
              <button type="button" onClick={onGoToSite}>
                <AdminUiIcon name="site" />
                Vai al sito
              </button>
            </div>
          </section>
        </div>
      </div>

      {toast ? (
        <div
          key={toast.id}
          className={`admin-toast${toast.tone === "error" ? " is-error" : ""}`}
          role="status"
        >
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
