"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { getClientAuth } from "@/lib/firebase-auth";
import {
  getUserPermissions,
  isAdminSessionExpired,
  markAdminActivity,
  signOutAdmin,
  resetAdminLoggingOut,
} from "@/lib/admin-session";

export function AdminLoginForm() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    // Arrivati qui dopo un Esci: il prossimo Esci deve ripartire da capo.
    resetAdminLoggingOut();
    const auth = getClientAuth();
    let active = true;

    const checkExistingSession = async () => {
      try {
        if (typeof auth.authStateReady === "function") {
          await auth.authStateReady();
        }

        if (!active) return;

        const user = auth.currentUser;
        if (user && (await getUserPermissions(user)).length > 0) {
          if (isAdminSessionExpired()) {
            // Sessione rimasta nel browser ma inattiva da troppo: password.
            await signOutAdmin(auth);
          } else {
            router.replace("/riservato/dashboard");
            return;
          }
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    };

    void checkExistingSession();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (
        user &&
        !isAdminSessionExpired() &&
        (await getUserPermissions(user)).length > 0
      ) {
        router.replace("/riservato/dashboard");
        return;
      }

      if (active) {
        setCheckingSession(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || checkingSession) return;

    setError(null);
    setLoading(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "").trim();

    try {
      const auth = getClientAuth();
      // Prima del login, così il listener qui sopra non vede la sessione come scaduta.
      markAdminActivity(true);
      const credentials = await signInWithEmailAndPassword(
        auth,
        email,
        password,
      );
      // Token rinnovato: contiene i permessi aggiornati dal titolare.
      const perms = await getUserPermissions(credentials.user, true);

      if (perms.length === 0) {
        await signOutAdmin(auth);
        setError("Questo account non ha permessi: chiedi al titolare.");
        setLoading(false);
        return;
      }

      // Senza ricaricare la pagina: se il browser non salva i dati del sito
      // (cookie bloccati, browser dentro alcune app) l'accesso resta in memoria
      // e un ricaricamento lo perderebbe.
      router.replace("/riservato/dashboard");
    } catch {
      setError("Credenziali non valide.");
      setLoading(false);
    }
  };

  // Mentre si controlla se si è già dentro: solo un cerchio che gira, così chi
  // è già collegato non vede comparire e sparire la pagina di accesso.
  if (checkingSession) {
    return (
      <main className="page-main admin-boot" role="status" aria-live="polite">
        <span className="admin-spinner" aria-hidden />
        <span className="sr-only">Verifica dell&apos;accesso in corso</span>
      </main>
    );
  }

  return (
    <main className="page-main">
      <section className="hero-mini admin-hero">
        <div className="container">
          <p className="hero-kicker">Area riservata</p>
          <h1>Accesso Amministratore</h1>
        </div>
      </section>

      <div className="container narrow admin-login-shell">
        <div className="card-block admin-login-card">
          <p className="section-subtitle">
            Accesso solo per account autorizzati.
          </p>
          <form className="booking-form admin-login-form" onSubmit={onSubmit}>
            <div className="admin-login-fields">
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                Password
                <span className="admin-password-field">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="admin-password-toggle"
                    aria-label={
                      showPassword ? "Nascondi password" : "Mostra password"
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </span>
              </label>
            </div>
            <button
              className="btn-primary admin-login-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? "Accesso..." : "Accedi"}
            </button>
            {error ? <p className="error-text">{error}</p> : null}
          </form>
        </div>
      </div>
    </main>
  );
}
