import { NextResponse } from "next/server";
import { z } from "zod";
import { sendPasswordResetIfStaff } from "@/lib/admin-users-server";
import { verifyTurnstileToken } from "@/lib/turnstile";

// "Password dimenticata?" dalla pagina di accesso. La risposta è sempre la
// stessa, così non si scopre quali indirizzi sono del personale; l'email parte
// solo verso account attivi con dei permessi (lib/admin-users-server.ts).

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  turnstileToken: z.string().max(2048).optional(),
  // Campo nascosto: lo compilano solo i bot.
  website: z.string().max(200).optional(),
});

const SAME_ANSWER = { ok: true };

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Scrivi un indirizzo email valido." }, { status: 400 });
  }

  const { email, turnstileToken, website } = parsed.data;
  if (website) return NextResponse.json(SAME_ANSWER);

  const humanVerified = await verifyTurnstileToken(
    turnstileToken,
    request.headers.get("cf-connecting-ip") ??
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
  );
  if (!humanVerified) {
    return NextResponse.json(
      { error: "Verifica anti-spam non superata. Riprova." },
      { status: 400 },
    );
  }

  await sendPasswordResetIfStaff(email);
  return NextResponse.json(SAME_ANSWER);
}
