"use client";

import { FormEvent, useState } from "react";
import { FirebaseError } from "firebase/app";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import { getClientAuth } from "@/lib/firebase-auth";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "@/lib/password-rules";

type AdminChangePasswordProps = {
  onClose: () => void;
};

function errorMessage(error: unknown) {
  if (error instanceof FirebaseError) {
    if (
      error.code === "auth/wrong-password" ||
      error.code === "auth/invalid-credential" ||
      error.code === "auth/invalid-login-credentials"
    ) {
      return "La password attuale non è corretta.";
    }
    if (error.code === "auth/too-many-requests") {
      return "Troppi tentativi. Riprova tra qualche minuto.";
    }
    if (error.code === "auth/weak-password") {
      return `Usa almeno ${MIN_PASSWORD_LENGTH} caratteri.`;
    }
    if (error.code === "auth/network-request-failed") {
      return "Connessione assente. Riprova.";
    }
  }
  return "Non è stato possibile cambiare la password. Riprova.";
}

/** Finestra «Cambia password»: chiede l'attuale, poi la nuova due volte. */
export function AdminChangePassword({ onClose }: AdminChangePasswordProps) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = passwordProblem(password.trim(), confirm.trim());
    if (problem) {
      setError(problem);
      return;
    }
    if (!current) {
      setError("Scrivi la password attuale.");
      return;
    }
    const user = getClientAuth().currentUser;
    if (!user?.email) {
      setError("Sessione scaduta. Esci e rientra.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, current.trim()),
      );
      await updatePassword(user, password.trim());
      setDone(true);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-change-password-title"
    >
      <div className="admin-modal admin-user-modal">
        <h3 id="admin-change-password-title">Cambia password</h3>
        {done ? (
          <>
            <p>Fatto: da ora entri con la nuova password.</p>
            <div className="admin-user-modal-actions">
              <button type="button" className="btn-primary" onClick={onClose} autoFocus>
                Chiudi
              </button>
            </div>
          </>
        ) : (
          <form className="booking-form" onSubmit={submit} noValidate>
            <label>
              Password attuale
              <input
                type="password"
                autoComplete="current-password"
                value={current}
                autoFocus
                onChange={(event) => setCurrent(event.target.value)}
              />
            </label>
            <label>
              Nuova password
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                minLength={MIN_PASSWORD_LENGTH}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <label>
              Ripeti la nuova password
              <input
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </label>
            {error ? <p className="error-text">{error}</p> : null}
            <div className="admin-user-modal-actions">
              <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
                Annulla
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Salvataggio..." : "Salva"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
