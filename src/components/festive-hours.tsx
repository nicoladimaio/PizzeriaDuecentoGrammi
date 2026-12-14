import { Link } from "@/i18n/navigation";
import type { FestiveException } from "@/lib/festive-season";

// «Orari delle feste» in home: una fila di foglietti da calendario con le
// chiusure e le aperture straordinarie tra il 20 dicembre e il 6 gennaio,
// solo dopo la conferma nel pannello (vedi pickFestiveExceptions). Nascosto
// fuori periodo anche se la pagina in cache è vecchia (classe festive-only).

const INTL_LOCALES: Record<string, string> = {
  it: "it-IT",
  en: "en-GB",
  es: "es-ES",
  de: "de-DE",
  fr: "fr-FR",
};

const dayParts = (dateKey: string, locale: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(INTL_LOCALES[locale] ?? "it-IT", {
      ...options,
      timeZone: "UTC",
    })
      .format(date)
      .replace(/\.$/, "");
  return {
    day,
    month: part({ month: "short" }),
    weekday: part({ weekday: "short" }),
    full: part({ weekday: "long", day: "numeric", month: "long" }),
  };
};

export function FestiveHours({
  days,
  locale,
  labels,
}: {
  days: FestiveException[];
  locale: string;
  labels: { title: string; book: string; closed: string; open: string };
}) {
  if (days.length === 0) return null;

  return (
    <section
      className="festive-hours festive-only"
      aria-labelledby="festive-hours-title"
    >
      <div className="festive-hours-head">
        <h2 id="festive-hours-title">{labels.title}</h2>
        <Link href="/prenotazioni">{labels.book} ›</Link>
      </div>
      <ul className="festive-hours-days">
        {days.map((day) => {
          const parts = dayParts(day.date, locale);
          const closed = day.kind === "closed";
          const status = closed ? labels.closed : labels.open;
          return (
            <li
              key={day.date}
              className={closed ? "is-closed" : undefined}
              aria-label={`${parts.full}: ${status}`}
            >
              <span className="festive-tile-month" aria-hidden>
                {parts.month}
              </span>
              <b aria-hidden>{parts.day}</b>
              <span className="festive-tile-weekday" aria-hidden>
                {parts.weekday}
              </span>
              <span className="festive-tile-status" aria-hidden>
                {status}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
