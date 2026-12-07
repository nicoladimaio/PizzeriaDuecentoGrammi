import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { requirePermission } from "@/lib/admin-auth";
import { getAdminDb } from "@/lib/firebase-admin";
import { RESERVATIONS, writeLegacyStatusCopy } from "@/lib/reservation-store";
import { buildReservationCode } from "@/lib/reservation-code";
import {
  DATE_KEY_REGEX,
  TIME_REGEX,
  countReservedSeats,
  resolveReservationSettings,
} from "@/lib/reservation-availability";

const manualReservationSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().max(254).email().optional().or(z.literal("")),
  date: z.string().regex(DATE_KEY_REGEX),
  time: z.string().regex(TIME_REGEX),
  guests: z.number().int().min(1).max(20),
  notes: z.string().max(300).optional(),
});

export async function POST(request: Request) {
  try {
    const adminCheck = await requirePermission(request, "reservations");
    if (!adminCheck.ok) return adminCheck.response;

    const payload = (await request.json()) as unknown;
    const parsed = manualReservationSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dati non validi." },
        { status: 400 },
      );
    }

    const db = getAdminDb();
    const nowIso = new Date().toISOString();
    const code = buildReservationCode();
    const reservationId = db.collection(RESERVATIONS).doc().id;
    const normalizedEmail = (parsed.data.email ?? "").trim();
    const normalizedPhone = (parsed.data.phone ?? "").trim();

    // Dall'area riservata si può prenotare anche fuori orario o in un giorno
    // chiuso: si controlla solo la capienza.
    const { capacityPerSlot: totalCapacity } = await resolveReservationSettings(db);

    const occupancySnap = await db
      .collection(RESERVATIONS)
      .where("date", "==", parsed.data.date)
      .where("time", "==", parsed.data.time)
      .get();

    const reservedSeats = countReservedSeats(occupancySnap.docs);

    if (reservedSeats + parsed.data.guests > totalCapacity) {
      return NextResponse.json(
        {
          error: "Capienza superata per questa fascia oraria.",
        },
        { status: 400 },
      );
    }

    const reservationDoc = {
      customerName: parsed.data.customerName,
      phone: normalizedPhone,
      email: normalizedEmail,
      date: parsed.data.date,
      time: parsed.data.time,
      guests: parsed.data.guests,
      notes: parsed.data.notes ?? "",
      code,
      status: "confirmed",
      arrived: false,
      ownerResponse: "",
      proposedDate: "",
      proposedTime: "",
      createdAt: nowIso,
      updatedAt: nowIso,
      createdAtServer: FieldValue.serverTimestamp(),
      updatedAtServer: FieldValue.serverTimestamp(),
      createdManually: true,
    };

    const batch = db.batch();
    batch.set(db.collection(RESERVATIONS).doc(reservationId), reservationDoc);
    writeLegacyStatusCopy(db, batch, reservationId, reservationDoc);
    await batch.commit();

    return NextResponse.json({ ok: true, code });
  } catch (error) {
    console.error("Errore POST /api/admin/reservations/manual", error);
    return NextResponse.json(
      { error: "Impossibile creare la prenotazione manuale." },
      { status: 500 },
    );
  }
}
