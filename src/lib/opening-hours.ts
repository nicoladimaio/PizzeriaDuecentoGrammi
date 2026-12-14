import { addDaysToDateKey, getWeekdayOfDateKey } from "./rome-time.ts";

// Orari del locale ricavati dalle impostazioni prenotazioni del pannello, così
// footer della home e dati per Google seguono giorni di chiusura e ferie.
// Funzioni pure: le usa il server (home) e il browser (stato "aperti ora").

export type OpeningHours = {
  /** Giorni della settimana aperti (0 = domenica). */
  workingDays: number[];
  /** Minuti dalla mezzanotte. */
  openMinutes: number;
  /** Può superare 24*60 se si chiude dopo mezzanotte. */
  closeMinutes: number;
  holidays: string[];
  specialOpenings: string[];
};

/** Il locale chiude un'ora dopo l'ultimo orario prenotabile. */
export const CLOSING_AFTER_LAST_BOOKING_MINUTES = 60;

const DAY_SHORT = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];
const DAY_LONG = [
  "domenica",
  "lunedì",
  "martedì",
  "mercoledì",
  "giovedì",
  "venerdì",
  "sabato",
];
/** Da lunedì a domenica, l'ordine in cui si leggono gli orari. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

// Le altre lingue: nomi di giorni e mesi dal browser/server (Intl), frasi qui.
// L'italiano resta con le sue frasi scritte a mano (elisioni, plurali).
const PHRASES: Record<
  string,
  {
    closedOne: (day: string) => string;
    closedMany: (days: string[], list: (items: string[]) => string) => string;
    openNow: string;
    opensAt: (time: string) => string;
    closedToday: string;
  }
> = {
  en: {
    closedOne: (day) => `Closed on ${day}`,
    closedMany: (days, list) => `Closed on ${list(days)}`,
    openNow: "Open now",
    opensAt: (time) => `Open tonight from ${time}`,
    closedToday: "Closed today",
  },
  fr: {
    closedOne: (day) => `Fermé le ${day}`,
    closedMany: (days, list) => `Fermé ${list(days.map((day) => `le ${day}`))}`,
    openNow: "Ouvert maintenant",
    opensAt: (time) => `Ouvert ce soir dès ${time}`,
    closedToday: "Fermé aujourd'hui",
  },
  es: {
    closedOne: (day) => `Cerrado los ${pluralEs(day)}`,
    closedMany: (days, list) => `Cerrado los ${list(days.map(pluralEs))}`,
    openNow: "Abierto ahora",
    opensAt: (time) => `Abierto esta noche desde las ${time}`,
    closedToday: "Hoy cerrado",
  },
  de: {
    closedOne: (day) => `${day} Ruhetag`,
    closedMany: (days, list) => `${list(days)} Ruhetag`,
    openNow: "Jetzt geöffnet",
    opensAt: (time) => `Heute ab ${time} Uhr geöffnet`,
    closedToday: "Heute geschlossen",
  },
};

/** "lunes" resta "lunes", "sábado" diventa "sábados". */
const pluralEs = (day: string) => (day.endsWith("s") ? day : `${day}s`);

const phrasesFor = (locale: string) =>
  locale === "it" ? null : (PHRASES[locale] ?? PHRASES.en);

// 2026-01-04 è una domenica: 4 + n dà il giorno n della settimana.
const weekdayName = (day: number, locale: string, style: "short" | "long") =>
  new Intl.DateTimeFormat(locale, { weekday: style, timeZone: "UTC" })
    .format(new Date(Date.UTC(2026, 0, 4 + day)))
    .replace(/\.$/, "");

const listOf = (locale: string) => (items: string[]) =>
  new Intl.ListFormat(locale, { type: "conjunction" }).format(items);

const dateKeyToUtc = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

export const formatMinutes = (minutes: number): string => {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const hours = String(Math.floor(normalized / 60)).padStart(2, "0");
  return `${hours}:${String(normalized % 60).padStart(2, "0")}`;
};

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

/** [2,3,4,5,6,0] → "Mar - Dom"; giorni non consecutivi → "Lun, Mer - Dom". */
export const describeWorkingDays = (
  workingDays: number[],
  locale = "it",
): string => {
  const short = (day: number) =>
    locale === "it" ? DAY_SHORT[day] : capitalize(weekdayName(day, locale, "short"));
  const open = WEEK_ORDER.filter((day) => workingDays.includes(day));
  if (open.length === 0) return "";

  const ranges: number[][] = [];
  for (const day of open) {
    const last = ranges.at(-1);
    const previous = last?.at(-1);
    if (
      last &&
      previous !== undefined &&
      WEEK_ORDER.indexOf(day) === WEEK_ORDER.indexOf(previous) + 1
    ) {
      last.push(day);
    } else {
      ranges.push([day]);
    }
  }

  return ranges
    .map((range) =>
      range.length === 1
        ? short(range[0])
        : `${short(range[0])} - ${short(range.at(-1) as number)}`,
    )
    .join(", ");
};

/** [1] → "Lunedì chiuso"; [1,2] → "Lunedì e martedì chiusi". */
export const describeClosedDays = (
  workingDays: number[],
  locale = "it",
): string => {
  const closedDays = WEEK_ORDER.filter((day) => !workingDays.includes(day));
  if (closedDays.length === 0) return "";
  const phrases = phrasesFor(locale);
  if (phrases) {
    const names = closedDays.map((day) => weekdayName(day, locale, "long"));
    return names.length === 1
      ? phrases.closedOne(names[0])
      : phrases.closedMany(names, listOf(locale));
  }
  const closed = closedDays.map((day) => DAY_LONG[day]);
  if (closed.length === 1) return `${capitalize(closed[0])} chiuso`;
  const list = `${closed.slice(0, -1).join(", ")} e ${closed.at(-1)}`;
  return `${capitalize(list)} chiusi`;
};

/** Raggruppa date consecutive: ["2026-08-11", "2026-08-12"] → [[inizio, fine]]. */
const toRanges = (dateKeys: string[]): Array<[string, string]> => {
  const sorted = [...new Set(dateKeys)].sort();
  const ranges: Array<[string, string]> = [];
  for (const date of sorted) {
    const last = ranges.at(-1);
    if (last && addDaysToDateKey(last[1], 1) === date) {
      last[1] = date;
    } else {
      ranges.push([date, date]);
    }
  }
  return ranges;
};

export type UpcomingException = {
  /** Primo giorno del gruppo, utile come chiave. */
  start: string;
  kind: "closed" | "open";
  /** "lun 21 dic", "24–25 dic", "31 dic – 1 gen". */
  label: string;
};

/** Data breve nella lingua: un giorno con il nome ("lun 21 dic"), più giorni senza. */
const formatShortRange = ([start, end]: [string, string], locale: string) => {
  const dayMonth = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  let text: string;
  if (start === end) {
    text = new Intl.DateTimeFormat(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(dateKeyToUtc(start));
  } else if (start.slice(0, 4) === end.slice(0, 4)) {
    text = dayMonth.formatRange(dateKeyToUtc(start), dateKeyToUtc(end));
  } else {
    // A cavallo d'anno Intl aggiunge l'anno: lo evitiamo.
    text = `${dayMonth.format(dateKeyToUtc(start))} – ${dayMonth.format(dateKeyToUtc(end))}`;
  }
  return text.replace(/[\u2009\u202f]/g, " ");
};

/**
 * Prossime date speciali, in ordine di data: chiusure e aperture straordinarie
 * che iniziano entro `withinDays` giorni (o sono già in corso).
 */
export const listUpcomingExceptions = (
  hours: OpeningHours,
  todayKey: string,
  withinDays = 14,
  locale = "it",
): UpcomingException[] => {
  const horizon = addDaysToDateKey(todayKey, withinDays);
  const relevant = ([start, end]: [string, string]) =>
    end >= todayKey && start <= horizon;
  const toItems = (dates: string[], kind: UpcomingException["kind"]) =>
    toRanges(dates)
      .filter(relevant)
      .map((range) => ({
        start: range[0],
        kind,
        label: formatShortRange(range, locale),
      }));

  return [
    ...toItems(hours.holidays, "closed"),
    ...toItems(
      hours.specialOpenings.filter(
        (date) => !hours.workingDays.includes(getWeekdayOfDateKey(date)),
      ),
      "open",
    ),
  ].sort((a, b) => a.start.localeCompare(b.start));
};

/** Il locale apre in questa data? (giorno lavorativo non in ferie, o apertura straordinaria) */
export const isOpenOn = (hours: OpeningHours, dateKey: string): boolean =>
  hours.specialOpenings.includes(dateKey) ||
  (hours.workingDays.includes(getWeekdayOfDateKey(dateKey)) &&
    !hours.holidays.includes(dateKey));

/** Stato del momento, per la riga sopra gli orari (ora italiana). */
export const getOpeningStatus = (
  hours: OpeningHours,
  now: { dateKey: string; minutes: number },
  locale = "it",
): { kind: "open" | "opens-later" | "closed-today"; text: string } | null => {
  const phrases = phrasesFor(locale);
  const openNow = phrases?.openNow ?? "Aperti ora";
  // Dopo mezzanotte si è ancora nel servizio della sera prima.
  const yesterday = addDaysToDateKey(now.dateKey, -1);
  if (
    hours.closeMinutes > 1440 &&
    now.minutes < hours.closeMinutes - 1440 &&
    isOpenOn(hours, yesterday)
  ) {
    return { kind: "open", text: openNow };
  }

  if (!isOpenOn(hours, now.dateKey)) {
    return {
      kind: "closed-today",
      text: phrases?.closedToday ?? "Oggi siamo chiusi",
    };
  }
  if (now.minutes < hours.openMinutes) {
    return {
      kind: "opens-later",
      text: phrases
        ? phrases.opensAt(formatMinutes(hours.openMinutes))
        : `Aperti stasera dalle ${formatMinutes(hours.openMinutes)}`,
    };
  }
  if (now.minutes < hours.closeMinutes) {
    return { kind: "open", text: openNow };
  }
  return null;
};
