import { describeWorkingDays } from "./opening-hours.ts";

type ServiceSettings = {
  workingDays: number[];
  openTime: string;
  closeTime: string;
  slotMinutes: number;
  capacityPerSlot: number;
};

/** Riepilogo in cima a Impostazioni › Orari: come stanno le cose, in due righe. */
export function describeServiceSummary(settings: ServiceSettings): {
  title: string;
  detail: string;
} {
  const open = new Set(settings.workingDays);
  const hours = `${settings.openTime} – ${settings.closeTime}`;
  const title =
    open.size === 0
      ? "Chiusi tutti i giorni"
      : open.size === 7
        ? `Aperti tutti i giorni, ${hours}`
        : `Aperti ${describeWorkingDays([...open])}, ${hours}`;
  const covers = settings.capacityPerSlot === 1 ? "coperto" : "coperti";
  return {
    title,
    detail: `Un turno ogni ${settings.slotMinutes} minuti · ${settings.capacityPerSlot} ${covers} per fascia`,
  };
}
