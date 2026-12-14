import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { requirePermission } from "@/lib/admin-auth";
import {
  festiveSeasonOf,
  isFestiveReminderDate,
  needsFestiveReminder,
  parseFestiveHoursState,
} from "@/lib/festive-season";
import { getAdminDb } from "@/lib/firebase-admin";
import { SETTINGS_CACHE_TAG } from "@/lib/restaurant-info";
import { getRomeNow } from "@/lib/rome-time";

// Promemoria di dicembre sugli orari delle feste (home del pannello).
// «Sono giuste» mostra il riquadro «Orari delle feste» nella home del sito,
// «Non quest'anno» chiude il promemoria senza mostrarlo. Vale per la stagione
// in corso: l'anno dopo il promemoria torna.

const settingsRef = () =>
  getAdminDb().collection("reservation_settings").doc("default");

const bodySchema = z.object({
  status: z.enum(["confirmed", "dismissed"]),
});

export async function GET(request: Request) {
  try {
    const adminCheck = await requirePermission(request, "settings");
    if (!adminCheck.ok) return adminCheck.response;

    const today = getRomeNow().dateKey;
    const snap = await settingsRef().get();
    const state = parseFestiveHoursState(snap.data()?.festiveHours);

    return NextResponse.json({
      showReminder: needsFestiveReminder(today, state),
      season: festiveSeasonOf(today),
    });
  } catch (error) {
    console.error("Errore GET /api/admin/reservations/festive-hours", error);
    return NextResponse.json(
      { error: "Impossibile leggere il promemoria delle feste." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const adminCheck = await requirePermission(request, "settings");
    if (!adminCheck.ok) return adminCheck.response;

    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Scelta non valida." }, { status: 400 });
    }

    const today = getRomeNow().dateKey;
    if (!isFestiveReminderDate(today)) {
      return NextResponse.json(
        { error: "Il promemoria delle feste vale dal 1° dicembre al 6 gennaio." },
        { status: 400 },
      );
    }

    await settingsRef().set(
      {
        festiveHours: {
          season: festiveSeasonOf(today),
          status: parsed.data.status,
          updatedAt: new Date().toISOString(),
        },
        updatedAtServer: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    // Riquadro in home: subito aggiornato.
    revalidateTag(SETTINGS_CACHE_TAG, { expire: 0 });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Errore POST /api/admin/reservations/festive-hours", error);
    return NextResponse.json(
      { error: "Impossibile salvare la scelta." },
      { status: 500 },
    );
  }
}
