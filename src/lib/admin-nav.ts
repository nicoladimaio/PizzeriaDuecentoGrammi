// Sezioni del pannello riservato e voci della barra (laterale sul computer,
// menu che scorre sul telefono). Niente import a runtime: il file gira anche
// sotto `node --test`.

import type { AdminPermission } from "./admin-permissions";

export type AdminSection = "home" | "reservations" | "menu" | "settings" | "users";

export type AdminNavItem = { section: AdminSection; label: string };

// Ordine fisso della barra; la home la vedono tutti.
const NAV: { section: AdminSection; label: string; needs: AdminPermission | null }[] = [
  { section: "home", label: "Home", needs: null },
  { section: "reservations", label: "Prenotazioni", needs: "reservations" },
  { section: "menu", label: "Menu", needs: "menu" },
  { section: "settings", label: "Impostazioni", needs: "settings" },
  { section: "users", label: "Utenti", needs: "users" },
];

export const canOpenSection = (
  perms: readonly AdminPermission[],
  section: AdminSection,
): boolean => {
  const entry = NAV.find((item) => item.section === section);
  return Boolean(entry) && (entry!.needs === null || perms.includes(entry!.needs));
};

export const visibleNavItems = (perms: readonly AdminPermission[]): AdminNavItem[] =>
  NAV.filter((item) => item.needs === null || perms.includes(item.needs)).map(
    ({ section, label }) => ({ section, label }),
  );

/** "Tutti i permessi", oppure i nomi brevi delle sezioni concesse. */
export const permissionsSummary = (perms: readonly AdminPermission[]): string => {
  const granted = NAV.filter((item) => item.needs && perms.includes(item.needs));
  if (granted.length === 0) return "Nessun permesso";
  if (granted.length === NAV.length - 1) return "Tutti i permessi";
  return granted.map((item) => item.label).join(", ");
};

export const sectionTitle = (section: AdminSection, firstName: string): string => {
  if (section === "home") return firstName ? `Ciao ${firstName}` : "Ciao";
  return NAV.find((item) => item.section === section)?.label ?? "";
};

/**
 * Telefono: le sezioni di lavoro vanno nella barra in basso, Utenti nel cerchio
 * con l'iniziale. Se resta solo la Home la barra non serve (tabs vuoto).
 */
export const phoneNav = (
  items: readonly AdminNavItem[],
): { tabs: AdminNavItem[]; more: AdminNavItem[] } => {
  const tabs = items.filter((item) => item.section !== "users");
  const more = items.filter((item) => item.section === "users");
  return { tabs: tabs.length > 1 ? tabs : [], more };
};
