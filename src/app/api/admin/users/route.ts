import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/admin-auth";
import {
  badRequest,
  emailSchema,
  isStaffRecord,
  listStaffUsers,
  nameSchema,
  permsSchema,
  sendInvite,
  setStaffPermissions,
  toStaffUser,
} from "@/lib/admin-users-server";
import { checkUserChange } from "@/lib/admin-users";
import { getAdminAuth } from "@/lib/firebase-admin";

// Elenco e creazione degli utenti dell'area riservata (permesso Utenti).

export async function GET(request: Request) {
  const check = await requirePermission(request, "users");
  if (!check.ok) return check.response;

  try {
    return NextResponse.json({ users: await listStaffUsers() });
  } catch (error) {
    console.error("Errore GET /api/admin/users", error);
    return badRequest("Impossibile leggere gli utenti.", 500);
  }
}

const createSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  perms: permsSchema,
});

export async function POST(request: Request) {
  const check = await requirePermission(request, "users");
  if (!check.ok) return check.response;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return badRequest("Controlla nome, email e permessi (almeno uno).");
  }
  const { email, name, perms } = parsed.data;

  try {
    const auth = getAdminAuth();
    // Se l'email è già un utente dell'area riservata si aggiornano i suoi
    // permessi, senza doppioni.
    let record = await auth.getUserByEmail(email).catch(() => null);

    // Account registrato da fuori (non creato da questa sezione): potrebbe
    // averlo aperto chiunque conoscendo l'email, con una password sua. Si
    // cancella e si ricrea, così entra solo chi riceve l'invito per email.
    if (record && !isStaffRecord(record)) {
      await auth.deleteUser(record.uid);
      record = null;
    }

    if (record) {
      const error = checkUserChange({
        actorUid: check.user.uid,
        targetUid: record.uid,
        users: await listStaffUsers(),
        change: { perms },
      });
      if (error) return badRequest(error, 409);
      record = await auth.updateUser(record.uid, { displayName: name });
    } else {
      record = await auth.createUser({ email, displayName: name });
    }

    await setStaffPermissions(record, perms);
    const user = toStaffUser(await auth.getUser(record.uid));
    const inviteSent = await sendInvite(user);

    return NextResponse.json({ user, inviteSent });
  } catch (error) {
    console.error("Errore POST /api/admin/users", error);
    return badRequest("Impossibile creare l'utente.", 500);
  }
}
