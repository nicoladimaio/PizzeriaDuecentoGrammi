"use client";

import { useEffect, useState } from "react";
import { AdminFestiveReminder } from "@/components/admin-festive-reminder";
import { AdminUiIcon } from "@/components/admin-ui-icon";
import type { SettingsTab } from "@/components/admin-reservations/types";
import { formatDayLabel } from "@/lib/admin-format";
import type { HomeReservation, HomeSummary } from "@/lib/admin-home";
import type { AdminSection } from "@/lib/admin-nav";
import { sendReservationDecision } from "@/lib/admin-reservation-decision";

/** Dove aprire una sezione quando ci si arriva dalla home. */
export type AdminSectionIntent = {
  action?: "new";
  tab?: SettingsTab;
  highlight?: string;
  /** Prenotazioni: giorno da aprire (YYYY-MM-DD). */
  date?: string;
};

type Toast = { id: number; message: string; tone: "ok" | "error" };

const PENDING_LIMIT = 5;
const TOAST_MS = 6000;

// Home dell'area riservata: solo le richieste da gestire e i tavoli di
// stasera. Chi non gestisce le prenotazioni trova i pulsanti delle sue sezioni.
export function AdminHome({
  summary,
  today,
  canReservations,
  canMenu,
  canSettings,
  onOpen,
}: {
  summary: HomeSummary;
  today: string;
  canReservations: boolean;
  canMenu: boolean;
  canSettings: boolean;
  onOpen: (section: AdminSection, intent?: AdminSectionIntent) => void;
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
      showToast(
        err instanceof Error ? err.message : "Conferma non riuscita.",
        "error",
      );
    } finally {
      setBusyCode(null);
    }
  };

  const { pending, tonight, guestsTonight } = summary;

  // Dicembre: promemoria sugli orari delle feste per chi gestisce gli orari.
  const festiveReminder = canSettings ? (
    <AdminFestiveReminder
      onOpenExceptions={() => onOpen("settings", { tab: "exceptions" })}
    />
  ) : null;

  if (!canReservations) {
    return (
      <div className="admin-home">
        {festiveReminder}
        <div className="admin-quick admin-home-sections">
          {canMenu ? (
            <button type="button" onClick={() => onOpen("menu")}>
              <AdminUiIcon name="menu" />
              Apri il menu
            </button>
          ) : null}
          {canSettings ? (
            <button type="button" onClick={() => onOpen("settings")}>
              <AdminUiIcon name="clock" />
              Orari e date speciali
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-home">
      {festiveReminder}
      <div className="admin-home-cols">
        <section
          className="admin-list-card"
          aria-labelledby="admin-home-pending"
        >
          <div className="admin-card-head">
            <h3 id="admin-home-pending">Da gestire</h3>
            <button
              type="button"
              className="admin-link-btn"
              onClick={() => onOpen("reservations")}
            >
              Vedi tutte
            </button>
          </div>
          <ul className="admin-list">
            {pending.length === 0 ? (
              <li>
                <p className="admin-list-empty">
                  Nessuna richiesta da gestire.
                </p>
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
                      <span className="admin-list-title">
                        {row.customerName}
                      </span>
                      <span className="admin-list-sub">
                        <span className="admin-guests">
                          <AdminUiIcon name="people" /> {row.guests}
                        </span>
                        {row.notes ? ` · ${row.notes}` : null}
                      </span>
                    </div>
                    {row.status === "pending" ? (
                      <span className="admin-pill is-new admin-hide-phone">
                        Nuova
                      </span>
                    ) : (
                      <span className="admin-pill is-wait admin-hide-phone">
                        In attesa
                      </span>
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
                          onOpen("reservations", { highlight: row.code })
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

        <div className="admin-home-side">
          <section
            className="admin-list-card"
            aria-labelledby="admin-home-tonight"
          >
            <div className="admin-card-head">
              <h3 id="admin-home-tonight">
                Stasera
                {guestsTonight > 0 ? (
                  <span className="admin-card-head-note">
                    {" "}
                    · {guestsTonight} coperti
                  </span>
                ) : null}
              </h3>
              <button
                type="button"
                className="admin-link-btn"
                onClick={() => onOpen("reservations")}
              >
                Apri
              </button>
            </div>
            <ul className="admin-list">
              {tonight.length === 0 ? (
                <li>
                  <p className="admin-list-empty">
                    Nessun tavolo confermato per stasera.
                  </p>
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
