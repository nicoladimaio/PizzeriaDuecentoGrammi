import type { UserRecord } from "firebase-admin/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_PERMISSIONS, readPermissions } from "@/lib/admin-permissions";
import type { StaffUser } from "@/lib/admin-users";
import { sendStaffInviteEmail, sendStaffPasswordResetEmail } from "@/lib/email";
import { getAdminAuth } from "@/lib/firebase-admin";
import { sitePasswordLink } from "@/lib/password-link";
import { SITE_URL } from "@/lib/seo";

// Operazioni sugli utenti dell'area riservata con Firebase Admin (solo server).

export const permsSchema = z.array(z.enum(ADMIN_PERMISSIONS)).min(1).max(4);
export const nameSchema = z.string().trim().min(1).max(60);
export const emailSchema = z.string().trim().toLowerCase().max(254).email();

/** Account creato dalla sezione Utenti (o dallo script del titolare). */
export const isStaffRecord = (record: UserRecord) => {
  const claims = record.customClaims ?? {};
  return claims.staff === true || Array.isArray(claims.perms);
};

export const toStaffUser = (record: UserRecord): StaffUser => ({
  uid: record.uid,
  email: record.email ?? "",
  name: record.displayName ?? "",
  perms: readPermissions(record.customClaims),
  disabled: record.disabled,
  // Invito in attesa finché la persona non ha scelto la password dal link.
  invitePending: !record.providerData.some(
    (provider) => provider.providerId === "password",
  ),
  lastSignInAt: record.metadata.lastSignInTime
    ? new Date(record.metadata.lastSignInTime).toISOString()
    : null,
});

/** Tutti gli account dell'area riservata (non quelli registrati da fuori). */
export const listStaffUsers = async (): Promise<StaffUser[]> => {
  const auth = getAdminAuth();
  const users: StaffUser[] = [];
  let pageToken: string | undefined;
  do {
    const page = await auth.listUsers(1000, pageToken);
    for (const record of page.users) {
      if (isStaffRecord(record)) users.push(toStaffUser(record));
    }
    pageToken = page.pageToken;
  } while (pageToken);
  return users.sort((a, b) =>
    (a.name || a.email).localeCompare(b.name || b.email, "it"),
  );
};

/** Salva i permessi mantenendo gli altri claim e fa rientrare l'utente. */
export const setStaffPermissions = async (
  record: UserRecord,
  perms: StaffUser["perms"],
) => {
  const auth = getAdminAuth();
  await auth.setCustomUserClaims(record.uid, {
    ...(record.customClaims ?? {}),
    perms,
    staff: true,
  });
  await auth.revokeRefreshTokens(record.uid);
};

/** Link alla pagina del sito per scegliere (o cambiare) la password. */
const passwordLinkFor = async (email: string) =>
  sitePasswordLink(await getAdminAuth().generatePasswordResetLink(email), SITE_URL);

/** Manda l'email con il link per scegliere la password. */
export const sendInvite = async (user: StaffUser): Promise<boolean> => {
  try {
    const link = await passwordLinkFor(user.email);
    await sendStaffInviteEmail({
      toEmail: user.email,
      name: user.name || user.email,
      link,
      perms: user.perms,
    });
    return true;
  } catch (error) {
    console.error("Errore invio invito utente", error);
    return false;
  }
};

/**
 * "Password dimenticata?": l'email parte solo verso account del personale
 * attivi. Chi chiede non sa mai se l'indirizzo esiste (risposta sempre uguale).
 */
export const sendPasswordResetIfStaff = async (email: string): Promise<void> => {
  let record: UserRecord;
  try {
    record = await getAdminAuth().getUserByEmail(email);
  } catch {
    return;
  }
  if (record.disabled || !record.email) return;
  if (readPermissions(record.customClaims).length === 0) return;
  try {
    await sendStaffPasswordResetEmail({
      toEmail: record.email,
      name: record.displayName || record.email,
      link: await passwordLinkFor(record.email),
    });
  } catch (error) {
    console.error("Errore invio email password", error);
  }
};

export const badRequest = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
