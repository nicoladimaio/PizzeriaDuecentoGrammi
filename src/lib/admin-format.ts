// Formati del pannello: giorni come "Oggi" / "Mer 9 dic", prezzi come
// "3,50 €". Tabelle fisse invece di Intl: stesso risultato su server, browser
// e test. Le date sono chiavi "AAAA-MM-GG" (giorno locale, non UTC).

const WEEKDAYS_SHORT = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
const MONTHS_SHORT = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const MONTHS_LONG = [
  "gennaio",
  "febbraio",
  "marzo",
  "aprile",
  "maggio",
  "giugno",
  "luglio",
  "agosto",
  "settembre",
  "ottobre",
  "novembre",
  "dicembre",
];

const parts = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return { year, month, day, weekday: new Date(year, month - 1, day).getDay() };
};

const dayNumber = (dateKey: string) => {
  const { year, month, day } = parts(dateKey);
  return Math.round(Date.UTC(year, month - 1, day) / 86_400_000);
};

/** "Oggi", "Domani", "Ieri", altrimenti "Mer 9 dic" (+ anno se diverso). */
export const formatDayLabel = (dateKey: string, today: string): string => {
  const diff = dayNumber(dateKey) - dayNumber(today);
  if (diff === 0) return "Oggi";
  if (diff === 1) return "Domani";
  if (diff === -1) return "Ieri";
  const { year, month, day, weekday } = parts(dateKey);
  const name = WEEKDAYS_SHORT[weekday];
  const label = `${name[0].toUpperCase()}${name.slice(1)} ${day} ${MONTHS_SHORT[month - 1]}`;
  return year === parts(today).year ? label : `${label} ${year}`;
};

const WEEKDAYS_LONG = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];

/** "Mercoledì 9 dicembre" (+ anno se diverso da quello di oggi). */
export const formatFullDay = (dateKey: string, today: string): string => {
  const { year, month, day, weekday } = parts(dateKey);
  const name = WEEKDAYS_LONG[weekday];
  const label = `${name[0].toUpperCase()}${name.slice(1)} ${day} ${MONTHS_LONG[month - 1]}`;
  return year === parts(today).year ? label : `${label} ${year}`;
};

/** "gio 24 dicembre 2026". */
export const formatLongDate = (dateKey: string): string => {
  const { year, month, day, weekday } = parts(dateKey);
  return `${WEEKDAYS_SHORT[weekday]} ${day} ${MONTHS_LONG[month - 1]} ${year}`;
};

/** "3,50 €". */
export const formatPrice = (value: number): string =>
  `${value.toFixed(2).replace(".", ",")} €`;
