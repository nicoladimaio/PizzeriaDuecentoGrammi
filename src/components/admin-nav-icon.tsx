import type { AdminSection } from "@/lib/admin-nav";

// Icone a linea delle sezioni del pannello (barra laterale e menu del telefono).
export function AdminNavIcon({ icon }: { icon: AdminSection }) {
  const commonProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "admin-nav-icon",
    "aria-hidden": true,
  };

  if (icon === "home") {
    return (
      <svg {...commonProps}>
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
        <path d="M9.5 21v-6h5v6" />
      </svg>
    );
  }

  if (icon === "reservations") {
    return (
      <svg {...commonProps}>
        <rect x="4" y="5" width="16" height="15" rx="2.5" />
        <path d="M8 3.5v3" />
        <path d="M16 3.5v3" />
        <path d="M4 9.5h16" />
        <path d="M8 13h3" />
        <path d="M8 16.5h6" />
      </svg>
    );
  }

  if (icon === "menu") {
    return (
      <svg {...commonProps}>
        <path d="M5 4.5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z" />
        <path d="M8 8h8" />
        <path d="M8 12h8" />
        <path d="M8 16h5" />
      </svg>
    );
  }

  if (icon === "users") {
    return (
      <svg {...commonProps}>
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
        <circle cx="17" cy="9" r="2.4" />
        <path d="M15.8 14.3c2.3.2 4 1.8 4.7 4.7" />
      </svg>
    );
  }

  // Impostazioni: due cursori (la vecchia rotella a 20px si leggeva come un puntino).
  return (
    <svg {...commonProps}>
      <path d="M4 7h10" />
      <path d="M18 7h2" />
      <circle cx="16" cy="7" r="2" />
      <path d="M4 17h4" />
      <path d="M12 17h8" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  );
}

type UiIcon = "site" | "logout" | "lock" | "burger" | "close";

const UI_PATHS: Record<UiIcon, string[]> = {
  // Freccia che esce da un riquadro: si va al sito pubblico.
  site: ["M14 4h6v6", "M20 4l-8.5 8.5", "M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"],
  logout: ["M14 5h3.5A1.5 1.5 0 0 1 19 6.5v11a1.5 1.5 0 0 1-1.5 1.5H14", "M10 8l-4 4 4 4", "M6 12h9"],
  // Lucchetto: cambia password.
  lock: ["M7 11V8a5 5 0 0 1 10 0v3", "M6.5 11h11A1.5 1.5 0 0 1 19 12.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-6A1.5 1.5 0 0 1 6.5 11z"],
  burger: ["M4 7h16", "M4 12h16", "M4 17h16"],
  close: ["M6 6l12 12", "M18 6L6 18"],
};

/** Icone di servizio: vai al sito, esci, apri e chiudi il menu. */
export function AdminUiIcon({ name }: { name: UiIcon }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="admin-nav-icon"
      aria-hidden
    >
      {UI_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
