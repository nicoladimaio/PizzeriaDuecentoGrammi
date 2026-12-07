import { NextResponse } from "next/server";
import type { DecodedIdToken } from "firebase-admin/auth";
import {
  hasAnyPermission,
  readPermissions,
  type AdminPermission,
} from "@/lib/admin-permissions";
import { getAdminAuth } from "@/lib/firebase-admin";

type PermissionCheck =
  | { ok: true; user: DecodedIdToken; perms: AdminPermission[] }
  | { ok: false; response: NextResponse };

const deny = (status: 401 | 403, error: string): PermissionCheck => ({
  ok: false,
  response: NextResponse.json({ error }, { status }),
});

/**
 * Verifica il token Firebase inviato come `Authorization: Bearer <token>` e
 * che l'utente abbia almeno uno dei permessi richiesti (claim `perms`).
 * Controlla anche che la sessione non sia stata revocata (utente disattivato
 * o permessi cambiati dal titolare).
 */
export const requirePermission = async (
  request: Request,
  required: AdminPermission | readonly AdminPermission[],
): Promise<PermissionCheck> => {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return deny(401, "Non autorizzato.");
  }

  let decoded: DecodedIdToken;
  try {
    decoded = await getAdminAuth().verifyIdToken(
      authHeader.slice("Bearer ".length),
      true,
    );
  } catch {
    return deny(401, "Sessione scaduta o non valida.");
  }

  const perms = readPermissions(decoded);
  if (!hasAnyPermission(perms, required)) {
    return deny(403, "Accesso negato.");
  }

  return { ok: true, user: decoded, perms };
};
