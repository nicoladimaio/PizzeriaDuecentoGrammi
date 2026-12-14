"use client";

import { useEffect, useState } from "react";
import { parseJsonResponse } from "@/components/admin-reservations/helpers";
import { getClientAuth } from "@/lib/firebase-auth";

// Promemoria di dicembre nella home del pannello (solo con il permesso
// Impostazioni): controllare chiusure e aperture delle feste, poi confermarle.
// Solo dopo «Sono giuste» il sito mostra il riquadro «Orari delle feste».

type Choice = "confirmed" | "dismissed";

const authorizedFetch = async (init?: RequestInit) => {
  const token = await getClientAuth().currentUser?.getIdToken();
  if (!token) throw new Error("Sessione admin non valida.");
  return fetch("/api/admin/reservations/festive-hours", {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
};

export function AdminFestiveReminder({
  onOpenExceptions,
}: {
  onOpenExceptions: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Choice | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    authorizedFetch()
      .then((response) => parseJsonResponse<{ showReminder?: boolean }>(response))
      .then((data) => {
        if (!cancelled) setVisible(Boolean(data.showReminder));
      })
      // Se non si riesce a leggerlo, il promemoria semplicemente non compare.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const choose = async (status: Choice) => {
    setBusy(true);
    setError(null);
    try {
      const response = await authorizedFetch({
        method: "POST",
        body: JSON.stringify({ status }),
      });
      const data = await parseJsonResponse<{ error?: string }>(response);
      if (!response.ok) throw new Error(data.error ?? "Salvataggio non riuscito.");
      setDone(status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Salvataggio non riuscito.");
    } finally {
      setBusy(false);
    }
  };

  if (!visible) return null;

  if (done) {
    return (
      <section className="admin-festive-card is-done" role="status">
        <p>
          {done === "confirmed"
            ? "Fatto: gli orari delle feste sono visibili nella home del sito."
            : "Va bene, quest'anno il riquadro degli orari delle feste non compare."}
        </p>
        <button
          type="button"
          className="admin-link-btn"
          onClick={() => setVisible(false)}
        >
          Chiudi
        </button>
      </section>
    );
  }

  return (
    <section className="admin-festive-card" aria-labelledby="admin-festive-title">
      <h3 id="admin-festive-title">Le feste si avvicinano: controlla gli orari</h3>
      <p>
        Segna chiusure e aperture straordinarie dal 20 dicembre al 6 gennaio.
        Quando sono giuste, confermale: solo allora i clienti le vedranno nella
        home del sito.
      </p>
      {error ? <p className="admin-festive-error">{error}</p> : null}
      <div className="admin-festive-actions">
        <button
          type="button"
          className="btn-primary admin-btn-sm"
          onClick={onOpenExceptions}
          disabled={busy}
        >
          Apri le eccezioni
        </button>
        <button
          type="button"
          className="btn-secondary admin-btn-sm"
          onClick={() => void choose("confirmed")}
          disabled={busy}
        >
          Sono giuste, mostrale
        </button>
        <button
          type="button"
          className="admin-link-btn"
          onClick={() => void choose("dismissed")}
          disabled={busy}
        >
          Non quest&apos;anno
        </button>
      </div>
    </section>
  );
}
