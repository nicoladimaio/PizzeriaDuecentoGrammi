// Tema natalizio del sito pubblico: dall'8 dicembre (Immacolata) al 6 gennaio
// (Epifania), ogni anno, in ora italiana. Funzioni pure, provate in
// tests/festive-season.test.ts. Le date sono chiavi "YYYY-MM-DD".

/** Mese-giorno di inizio e fine del tema (estremi compresi). */
export const FESTIVE_START = "12-08";
export const FESTIVE_END = "01-06";

/** Dal 1° dicembre il pannello ricorda di controllare gli orari delle feste. */
export const FESTIVE_REMINDER_START = "12-01";

/** Giorni di festa segnati con un puntino nel calendario delle prenotazioni. */
export const FESTIVE_DAYS = ["12-24", "12-25", "12-26", "12-31", "01-01", "01-06"];

/** Il riquadro «Orari delle feste» mostra le eccezioni da questa data. */
export const FESTIVE_HOURS_FROM = "12-20";

/** Attributo su <html> che accende il tema (vedi globals.css). */
export const FESTIVE_ATTRIBUTE = "data-festive";

const monthDay = (dateKey: string) => dateKey.slice(5, 10);
const year = (dateKey: string) => Number(dateKey.slice(0, 4));

/** Vero dall'8 dicembre al 6 gennaio compresi. */
export const isFestiveDate = (dateKey: string): boolean => {
  const md = monthDay(dateKey);
  return md >= FESTIVE_START || md <= FESTIVE_END;
};

/** Vero dal 1° dicembre al 6 gennaio compresi (promemoria nel pannello). */
export const isFestiveReminderDate = (dateKey: string): boolean => {
  const md = monthDay(dateKey);
  return md >= FESTIVE_REMINDER_START || md <= FESTIVE_END;
};

/**
 * Stagione delle feste a cui appartiene una data: l'anno del dicembre.
 * "2026-12-20" e "2027-01-03" → "2026".
 */
export const festiveSeasonOf = (dateKey: string): string =>
  String(monthDay(dateKey) <= FESTIVE_END ? year(dateKey) - 1 : year(dateKey));

/** Primo e ultimo giorno delle date mostrate nel riquadro «Orari delle feste». */
export const festiveHoursRange = (season: string) => ({
  from: `${season}-${FESTIVE_HOURS_FROM}`,
  to: `${Number(season) + 1}-${FESTIVE_END}`,
});

/** 24, 25, 26, 31 dicembre, 1 e 6 gennaio. */
export const isFestiveDay = (dateKey: string): boolean =>
  FESTIVE_DAYS.includes(monthDay(dateKey));

export type FestiveHoursState = {
  season: string;
  status: "confirmed" | "dismissed";
};

/** Legge il campo `festiveHours` delle impostazioni prenotazioni. */
export const parseFestiveHoursState = (
  value: unknown,
): FestiveHoursState | null => {
  if (!value || typeof value !== "object") return null;
  const { season, status } = value as Record<string, unknown>;
  if (typeof season !== "string" || !/^\d{4}$/.test(season)) return null;
  if (status !== "confirmed" && status !== "dismissed") return null;
  return { season, status };
};

export type FestiveException = { date: string; kind: "closed" | "extra" };

/**
 * Chiusure e aperture straordinarie da mostrare sul sito: solo se la stagione
 * in corso è stata confermata nel pannello, solo da oggi in poi e solo tra il
 * 20 dicembre e il 6 gennaio.
 */
export const pickFestiveExceptions = (
  today: string,
  state: FestiveHoursState | null,
  holidays: string[],
  specialOpenings: string[],
): FestiveException[] => {
  if (!isFestiveDate(today)) return [];
  const season = festiveSeasonOf(today);
  if (state?.season !== season || state.status !== "confirmed") return [];

  const { from, to } = festiveHoursRange(season);
  const start = today > from ? today : from;
  const inRange = (date: string) => date >= start && date <= to;

  return [
    ...holidays.filter(inRange).map((date) => ({ date, kind: "closed" as const })),
    ...specialOpenings
      .filter(inRange)
      .map((date) => ({ date, kind: "extra" as const })),
  ].sort((a, b) => a.date.localeCompare(b.date));
};

/** Il promemoria va mostrato? Solo nel periodo e finché non si è scelto. */
export const needsFestiveReminder = (
  today: string,
  state: FestiveHoursState | null,
): boolean =>
  isFestiveReminderDate(today) && state?.season !== festiveSeasonOf(today);

/**
 * Script eseguito nel <head> prima che la pagina venga disegnata: accende il
 * tema nelle pagine pubbliche (mai in /riservato) secondo la data italiana.
 * In sviluppo `?festa=1` / `?festa=0` lo forza per le prove (vale per la
 * scheda finché non si chiude).
 */
export const buildFestiveScript = (allowOverride: boolean): string => {
  const override = allowOverride
    ? `var q=new URLSearchParams(location.search).get("festa");if(q==="1"||q==="0")sessionStorage.setItem("festa",q);var f=sessionStorage.getItem("festa");if(f==="1")on=true;if(f==="0")on=false;`
    : "";
  return `(function(){try{var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",month:"2-digit",day:"2-digit"}).formatToParts(new Date());var m="",d="";p.forEach(function(x){if(x.type==="month")m=x.value;if(x.type==="day")d=x.value});var md=m+"-"+d;var on=md>="${FESTIVE_START}"||md<="${FESTIVE_END}";${override}if(on&&location.pathname.indexOf("/riservato")!==0)document.documentElement.setAttribute("${FESTIVE_ATTRIBUTE}","");}catch(e){}})()`;
};
