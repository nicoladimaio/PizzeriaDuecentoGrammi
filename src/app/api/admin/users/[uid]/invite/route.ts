import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/admin-auth";
import { badRequest, listStaffUsers, sendInvite } from "@/lib/admin-users-server";

// Rimanda l'email con il link per scegliere (o reimpostare) la password.

export async function POST(
  request: Request,
  context: { params: Promise<{ uid: string }> },
) {
  const check = await requirePermission(request, "users");
  if (!check.ok) return check.response;

  try {
    const { uid } = await context.params;
    const target = (await listStaffUsers()).find((user) => user.uid === uid);
    if (!target) return badRequest("Utente non trovato.", 404);
    if (target.disabled) return badRequest("L'utente è disattivato.", 409);

    if (!(await sendInvite(target))) {
      return badRequest("Email non inviata, riprova più tardi.", 502);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Errore POST /api/admin/users/[uid]/invite", error);
    return badRequest("Impossibile inviare l'invito.", 500);
  }
}
