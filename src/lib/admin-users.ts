// Utenti dell'area riservata: tipo condiviso tra pannello e API, e controlli
// che evitano di restare chiusi fuori (nessuno più con il permesso Utenti).
// Gira anche sotto `node --test`: gli import a runtime hanno l'estensione .ts.

import { ADMIN_PERMISSIONS, type AdminPermission } from "./admin-permissions.ts";

export type StaffUser = {
  uid: string;
  email: string;
  name: string;
  perms: AdminPermission[];
  disabled: boolean;
  /** Non ha ancora mai fatto l'accesso (invito non usato). */
  invitePending: boolean;
  lastSignInAt: string | null;
};

export type StaffUserChange = {
  perms?: AdminPermission[];
  disabled?: boolean;
  delete?: boolean;
};

const isActiveManager = (user: Pick<StaffUser, "perms" | "disabled">) =>
  !user.disabled && user.perms.includes("users");

/** Messaggio d'errore se la modifica non è permessa, altrimenti null. */
export const checkUserChange = ({
  actorUid,
  targetUid,
  users,
  change,
}: {
  actorUid: string;
  targetUid: string;
  users: StaffUser[];
  change: StaffUserChange;
}): string | null => {
  const self = actorUid === targetUid;

  if (self && change.delete) return "Non puoi eliminare il tuo account.";
  if (self && change.disabled) return "Non puoi disattivare il tuo account.";
  const target = users.find((user) => user.uid === targetUid);

  // I propri permessi li cambia solo un altro utente con il permesso Utenti:
  // così nessuno si toglie (o si aggiunge) qualcosa per sbaglio.
  if (self && change.perms) {
    const current = new Set(target?.perms ?? []);
    const same =
      change.perms.length === current.size &&
      change.perms.every((perm) => current.has(perm));
    if (!same) {
      return "Non puoi cambiare i tuoi permessi: chiedi a un altro utente con il permesso Utenti.";
    }
  }

  if (!target || !isActiveManager(target)) return null;

  const after = change.delete
    ? null
    : {
        perms: change.perms ?? target.perms,
        disabled: change.disabled ?? target.disabled,
      };
  if (after && isActiveManager(after)) return null;

  const otherManagers = users.filter(
    (user) => user.uid !== targetUid && isActiveManager(user),
  );
  if (otherManagers.length === 0) {
    return "È l'ultimo utente attivo con il permesso Utenti: prima dai questo permesso a qualcun altro.";
  }
  return null;
};

/**
 * Accende o spegne un permesso tenendo l'ordine standard. Restituisce null se
 * spegnerebbe l'ultimo: per togliere l'accesso c'è Disattiva.
 */
export const toggleStaffPermission = (
  perms: readonly AdminPermission[],
  permission: AdminPermission,
): AdminPermission[] | null => {
  if (perms.includes(permission)) {
    const next = perms.filter((entry) => entry !== permission);
    return next.length > 0 ? next : null;
  }
  return ADMIN_PERMISSIONS.filter(
    (entry) => entry === permission || perms.includes(entry),
  );
};

export type StaffRoleId = "sala" | "cucina" | "gestione";

/** Ruoli veloci di "Aggiungi persona": scorciatoie per i permessi. */
export const STAFF_ROLES: readonly {
  id: StaffRoleId;
  label: string;
  hint: string;
  perms: AdminPermission[];
}[] = [
  { id: "sala", label: "Sala", hint: "Prenotazioni", perms: ["reservations"] },
  { id: "cucina", label: "Cucina", hint: "Menu", perms: ["menu"] },
  { id: "gestione", label: "Gestione", hint: "Tutto", perms: [...ADMIN_PERMISSIONS] },
];

/** Il ruolo veloce con esattamente questi permessi, se c'è. */
export const roleForPerms = (
  perms: readonly AdminPermission[],
): StaffRoleId | null =>
  STAFF_ROLES.find(
    (role) =>
      role.perms.length === new Set(perms).size &&
      role.perms.every((perm) => perms.includes(perm)),
  )?.id ?? null;
