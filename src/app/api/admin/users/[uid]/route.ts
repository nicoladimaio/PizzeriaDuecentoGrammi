import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/admin-auth";
import {
  badRequest,
  listStaffUsers,
  nameSchema,
  permsSchema,
  setStaffPermissions,
  toStaffUser,
} from "@/lib/admin-users-server";
import { checkUserChange } from "@/lib/admin-users";
import { getAdminAuth } from "@/lib/firebase-admin";

// Modifica ed eliminazione di un utente dell'area riservata (permesso Utenti).

type Context = { params: Promise<{ uid: string }> };

const patchSchema = z
  .object({
    name: nameSchema.optional(),
    perms: permsSchema.optional(),
    disabled: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

const findStaff = async (uid: string) => {
  const users = await listStaffUsers();
  return { users, target: users.find((user) => user.uid === uid) };
};

export async function PATCH(request: Request, context: Context) {
  const check = await requirePermission(request, "users");
  if (!check.ok) return check.response;

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Dati non validi.");
  const { name, perms, disabled } = parsed.data;

  try {
    const { uid } = await context.params;
    const { users, target } = await findStaff(uid);
    if (!target) return badRequest("Utente non trovato.", 404);

    const error = checkUserChange({
      actorUid: check.user.uid,
      targetUid: uid,
      users,
      change: { perms, disabled },
    });
    if (error) return badRequest(error, 409);

    const auth = getAdminAuth();
    if (name !== undefined || disabled !== undefined) {
      await auth.updateUser(uid, {
        ...(name !== undefined ? { displayName: name } : {}),
        ...(disabled !== undefined ? { disabled } : {}),
      });
    }
    if (perms) {
      await setStaffPermissions(await auth.getUser(uid), perms);
    } else if (disabled) {
      await auth.revokeRefreshTokens(uid);
    }

    return NextResponse.json({ user: toStaffUser(await auth.getUser(uid)) });
  } catch (error) {
    console.error("Errore PATCH /api/admin/users/[uid]", error);
    return badRequest("Impossibile salvare le modifiche.", 500);
  }
}

export async function DELETE(request: Request, context: Context) {
  const check = await requirePermission(request, "users");
  if (!check.ok) return check.response;

  try {
    const { uid } = await context.params;
    const { users, target } = await findStaff(uid);
    if (!target) return badRequest("Utente non trovato.", 404);

    const error = checkUserChange({
      actorUid: check.user.uid,
      targetUid: uid,
      users,
      change: { delete: true },
    });
    if (error) return badRequest(error, 409);

    await getAdminAuth().deleteUser(uid);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Errore DELETE /api/admin/users/[uid]", error);
    return badRequest("Impossibile eliminare l'utente.", 500);
  }
}
