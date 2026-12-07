"use client";

import { FormEvent, useState } from "react";
import { TurnstileWidget } from "@/components/turnstile-widget";

/**
 * "Password dimenticata?": chiede l'email e fa partire il link per sceglierne
 * una nuova. Il messaggio finale è sempre lo stesso, che l'indirizzo sia del
 * personale o no.
 */
export function AdminForgotPassword({
  initialEmail,
  onBack,
}: {
  initialEmail: string;
  onBack: () => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          website,
          turnstileToken: turnstileToken ?? undefined,
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Invio non riuscito, riprova.");
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invio non riuscito, riprova.");
      // Il codice anti-spam vale una volta sola: se ne prepara uno nuovo.
      setTurnstileToken(null);
      setTurnstileKey((key) => key + 1);
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="admin-login-form admin-auth-done">
        <p>
          Se <strong>{email.trim()}</strong> è un account dell&apos;area riservata,
          tra poco ti arriva un&apos;email con il link per scegliere la nuova
          password. Guarda anche nella posta indesiderata.
        </p>
        <button type="button" className="btn-secondary" onClick={onBack}>
          Torna all&apos;accesso
        </button>
      </div>
    );
  }

  return (
    <form className="booking-form admin-login-form" onSubmit={onSubmit}>
      <div className="admin-login-fields">
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
      </div>
      <input
        className="booking-honeypot"
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(event) => setWebsite(event.target.value)}
      />
      <TurnstileWidget key={turnstileKey} language="it" onToken={setTurnstileToken} />
      <button className="btn-primary admin-login-submit" type="submit" disabled={sending}>
        {sending ? "Invio..." : "Mandami il link"}
      </button>
      {error ? <p className="error-text">{error}</p> : null}
      <button type="button" className="admin-link-btn admin-login-forgot" onClick={onBack}>
        Torna all&apos;accesso
      </button>
    </form>
  );
}
