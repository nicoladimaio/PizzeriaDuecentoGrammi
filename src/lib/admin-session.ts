// Firebase tiene l'admin collegato a tempo indeterminato (la sessione resta nel
// browser anche chiudendolo). Qui si salva l'ora dell'ultima attività
// nell'area riservata: se è passato troppo tempo, all'accesso successivo si
// esce e va reinserita la password.

import { signOut, type Auth, type User } from "firebase/auth";
import {
  readPermissions,
  type AdminPermission,
} from "@/lib/admin-permissions";
import { createActivityStore } from "@/lib/admin-activity";

export { ADMIN_INACTIVITY_LIMIT_MS } from "@/lib/admin-activity";

const activity = createActivityStore(() => window.localStorage);

export const markAdminActivity = (force = false) => activity.mark(force);

/** Vero se non c'è attività registrata o se l'ultima è troppo vecchia. */
export const isAdminSessionExpired = (): boolean => activity.isExpired();

// Uscita volontaria (tasto Esci) in corso: chi controlla la sessione non deve
// navigare per conto suo, altrimenti due navigazioni si contendono la pagina.
let loggingOut = false;

export const markAdminLoggingOut = () => {
  loggingOut = true;
};

export const isAdminLoggingOut = () => loggingOut;

/** Azzerato dalla pagina di accesso, così il prossimo Esci funziona. */
export const resetAdminLoggingOut = () => {
  loggingOut = false;
};

export const signOutAdmin = async (auth: Auth) => {
  activity.clear();
  await signOut(auth);
};

/** Permessi dell'utente collegato, letti dal token (forceRefresh: dal server). */
export const getUserPermissions = async (
  user: User | null,
  forceRefresh = false,
): Promise<AdminPermission[]> => {
  if (!user) return [];
  try {
    const result = await user.getIdTokenResult(forceRefresh);
    return readPermissions(result.claims);
  } catch {
    return [];
  }
};
