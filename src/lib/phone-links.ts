// Link per chiamare o scrivere su WhatsApp al cliente di una prenotazione.

/** "tel:+393331234567": solo cifre e il + iniziale. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/**
 * Chat WhatsApp con il cliente (si apre soltanto, nessun messaggio parte).
 * Senza prefisso internazionale si intende un numero italiano (+39).
 * null se il numero è vuoto o troppo corto.
 */
export const whatsappHref = (phone: string): string | null => {
  const trimmed = phone.trim();
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) {
    // già internazionale
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else {
    digits = `39${digits}`;
  }
  return digits.length >= 8 ? `https://wa.me/${digits}` : null;
};
