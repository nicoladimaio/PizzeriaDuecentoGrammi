import { getClientAuth } from "@/lib/firebase-auth";
import { parseJsonResponse } from "@/components/admin-reservations/helpers";
import type { ActionType } from "@/components/admin-reservations/types";

// Decisione su una prenotazione (accetta, rifiuta, proponi, elimina).
// Usata dalla home e dalla sezione Prenotazioni: stessa chiamata, stessi errori.

export type ReservationDecision = {
  code: string;
  action: ActionType;
  ownerResponse?: string;
  proposedDate?: string;
  proposedTime?: string;
};

/** Lancia un errore se la decisione non è salvata; `notificationError` se l'email al cliente non è partita. */
export const sendReservationDecision = async ({
  code,
  action,
  ownerResponse = "",
  proposedDate = "",
  proposedTime = "",
}: ReservationDecision): Promise<{ notificationError?: string }> => {
  const token = await getClientAuth().currentUser?.getIdToken();
  if (!token) {
    throw new Error("Sessione admin non valida.");
  }

  const response = await fetch(`/api/reservations/${code}/decision`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, ownerResponse, proposedDate, proposedTime }),
  });

  const data = await parseJsonResponse<{
    error?: string;
    customerNotificationSent?: boolean;
    customerNotificationError?: string;
  }>(response);
  if (!response.ok) {
    throw new Error(data.error ?? "Aggiornamento non riuscito.");
  }

  return data.customerNotificationSent === false && data.customerNotificationError
    ? { notificationError: data.customerNotificationError }
    : {};
};
