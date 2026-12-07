// Utenti dell'area riservata: tipo condiviso tra pannello e API, e controlli
// che evitano di restare chiusi fuori (nessuno più con il permesso Utenti).
// Niente import a runtime: il file gira anche sotto `node --test`.

import type { AdminPermission } from "./admin-permissions";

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
  if (self && change.perms && !change.perms.includes("users")) {
    return "Non puoi toglierti il permesso Utenti.";
  }

  const target = users.find((user) => user.uid === targetUid);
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
