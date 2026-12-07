/** Guscio comune delle pagine di accesso e password dell'area riservata. */
export function AdminAuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="page-main">
      <section className="hero-mini admin-hero">
        <div className="container">
          <p className="hero-kicker">Area riservata</p>
          <h1>{title}</h1>
        </div>
      </section>

      <div className="container narrow admin-login-shell">
        <div className="card-block admin-login-card">
          {subtitle ? <p className="section-subtitle">{subtitle}</p> : null}
          {children}
        </div>
      </div>
    </main>
  );
}

/** Cerchio che gira, a pagina intera, mentre si controlla qualcosa. */
export function AdminBootSpinner({ label }: { label: string }) {
  return (
    <main className="page-main admin-boot" role="status" aria-live="polite">
      <span className="admin-spinner" aria-hidden />
      <span className="sr-only">{label}</span>
    </main>
  );
}
