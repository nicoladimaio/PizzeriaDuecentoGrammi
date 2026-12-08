import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/admin-auth";
import { removePushToken, savePushToken } from "@/lib/push-server";

// «Avvisami su questo telefono»: registra o toglie il telefono per le
// notifiche delle nuove prenotazioni (serve il permesso Prenotazioni).

const bodySchema = z.object({ token: z.string().trim().min(20).max(4096) });

const readToken = async (request: Request) => {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  return parsed.success ? parsed.data.token : null;
};

export async function POST(request: Request) {
  const check = await requirePermission(request, "reservations");
  if (!check.ok) return check.response;

  const token = await readToken(request);
  if (!token) return NextResponse.json({ error: "Dati non validi." }, { status: 400 });

  try {
    await savePushToken(check.user.uid, token, request.headers.get("user-agent") ?? "");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Errore POST /api/admin/push", error);
    return NextResponse.json({ error: "Impossibile attivare gli avvisi." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const check = await requirePermission(request, "reservations");
  if (!check.ok) return check.response;

  const token = await readToken(request);
  if (!token) return NextResponse.json({ error: "Dati non validi." }, { status: 400 });

  try {
    await removePushToken(check.user.uid, token);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Errore DELETE /api/admin/push", error);
    return NextResponse.json({ error: "Impossibile togliere gli avvisi." }, { status: 500 });
  }
}
