// Permessi dell'area riservata. Stanno nel claim `perms` dell'account
// Firebase (lista di chiavi) e li leggono allo stesso modo le regole Firebase,
// le API del server e il pannello. Niente import con alias "@/": il file gira
// anche sotto `node --test`.

export const ADMIN_PERMISSIONS = [
  "reservations",
  "settings",
  "menu",
  "users",
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export const ADMIN_PERMISSION_LABELS: Record<
  AdminPermission,
  { label: string; short: string; description: string }
> = {
  reservations: {
    label: "Prenotazioni",
    short: "Prenotazioni",
    description:
      "Vedere le richieste, accettare, rifiutare o proporre un altro orario, prenotazioni a mano, arrivi.",
  },
  settings: {
    label: "Impostazioni prenotazioni",
    // Nome breve per le pastiglie della sezione Utenti.
    short: "Orari",
    description: "Orari, capienza per fascia, giorni di chiusura ed eccezioni.",
  },
  menu: {
    label: "Menu",
    short: "Menu",
    description: "Piatti, categorie, ingredienti, foto e traduzioni.",
  },
  users: {
    label: "Utenti",
    short: "Utenti",
    description: "Creare, modificare e disattivare utenti e i loro permessi.",
  },
};

export const isAdminPermission = (value: unknown): value is AdminPermission =>
  typeof value === "string" &&
  (ADMIN_PERMISSIONS as readonly string[]).includes(value);

/** Permessi validi del claim `perms`, senza doppioni e nell'ordine standard. */
export const readPermissions = (
  claims: Record<string, unknown> | undefined | null,
): AdminPermission[] => {
  const raw = claims?.perms;
  if (!Array.isArray(raw)) return [];
  return ADMIN_PERMISSIONS.filter((permission) => raw.includes(permission));
};

/** Vero se l'utente ha almeno uno dei permessi richiesti. */
export const hasAnyPermission = (
  perms: readonly AdminPermission[],
  required: AdminPermission | readonly AdminPermission[],
): boolean => {
  const list: readonly AdminPermission[] =
    typeof required === "string" ? [required] : required;
  return list.some((permission) => perms.includes(permission));
};
