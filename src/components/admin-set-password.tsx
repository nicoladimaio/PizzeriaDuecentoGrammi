"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { AdminAuthShell, AdminBootSpinner } from "@/components/admin-auth-shell";
import { getClientAuth } from "@/lib/firebase-auth";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "@/lib/password-rules";

const LOGIN_PATH = "/riservato/accesso-200g";

type State =
  | { step: "checking" }
  | { step: "invalid" }
  | { step: "form"; email: string }
  | { step: "done"; email: string };

/**
 * Pagina del sito per scegliere la password: dall'email di invito, da
 * "Password dimenticata?" e da "Cambia password". Finito, porta all'accesso
 * con l'email già scritta.
 */
export function AdminSetPassword({ code }: { code: string }) {
  const [state, setState] = useState<State>(
    code ? { step: "checking" } : { step: "invalid" },
  );
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    let active = true;
    verifyPasswordResetCode(getClientAuth(), code)
      .then((email) => {
        if (active) setState({ step: "form", email });
      })
      .catch(() => {
        if (active) setState({ step: "invalid" });
      });
    return () => {
      active = false;
    };
  }, [code]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state.step !== "form" || saving) return;
    // Come all'accesso, gli spazi all'inizio e alla fine non contano.
    const chosen = password.trim();
    const problem = passwordProblem(chosen, confirm.trim());
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await confirmPasswordReset(getClientAuth(), code, chosen);
      setState({ step: "done", email: state.email });
    } catch {
      setError("Il link non vale più: chiedine uno nuovo dalla pagina di accesso.");
    } finally {
      setSaving(false);
    }
  };

  if (state.step === "checking") {
    return <AdminBootSpinner label="Controllo del link in corso" />;
  }

  if (state.step === "invalid") {
    return (
      <AdminAuthShell title="Link scaduto">
        <div className="admin-login-form admin-auth-done">
          <p>
            Questo link non vale più: è scaduto o è già stato usato. Dalla pagina
            di accesso tocca <strong>Password dimenticata?</strong> e te ne
            mandiamo uno nuovo.
          </p>
          <Link className="btn-primary" href={LOGIN_PATH}>
            Vai all&apos;accesso
          </Link>
        </div>
      </AdminAuthShell>
    );
  }

  if (state.step === "done") {
    return (
      <AdminAuthShell title="Password salvata">
        <div className="admin-login-form admin-auth-done">
          <p>
            Fatto. Ora entra con <strong>{state.email}</strong> e la password
            appena scelta.
          </p>
          <Link
            className="btn-primary"
            href={`${LOGIN_PATH}?email=${encodeURIComponent(state.email)}`}
          >
            Entra
          </Link>
        </div>
      </AdminAuthShell>
    );
  }

  return (
    <AdminAuthShell
      title="Scegli la password"
      subtitle={`Per ${state.email}. Almeno ${MIN_PASSWORD_LENGTH} caratteri.`}
    >
      <form className="booking-form admin-login-form" onSubmit={onSubmit}>
        {/* Per i gestori di password: a quale account appartiene. */}
        <input type="email" autoComplete="username" value={state.email} readOnly hidden />
        <div className="admin-login-fields">
          <label>
            Nuova password
            <span className="admin-password-field">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="admin-password-toggle"
                aria-label={showPassword ? "Nascondi password" : "Mostra password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "🙈" : "👁"}
              </button>
            </span>
          </label>
          <label>
            Ripeti la password
            <input
              name="confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
          </label>
        </div>
        <button className="btn-primary admin-login-submit" type="submit" disabled={saving}>
          {saving ? "Salvataggio..." : "Salva la password"}
        </button>
        {error ? <p className="error-text">{error}</p> : null}
      </form>
    </AdminAuthShell>
  );
}
