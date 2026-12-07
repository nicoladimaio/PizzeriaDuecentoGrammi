"use client";

import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { languageSwitchHref, type SiteLocale } from "@/lib/locale-path";

// Nome di ogni lingua scritto nella lingua stessa, come d'uso nei selettori.
export const LANGUAGES: Record<SiteLocale, { name: string; flag: string }> = {
  it: { name: "Italiano", flag: "/assets/flags/it.svg" },
  en: { name: "English", flag: "/assets/flags/gb.svg" },
  es: { name: "Español", flag: "/assets/flags/es.svg" },
  de: { name: "Deutsch", flag: "/assets/flags/de.svg" },
  fr: { name: "Français", flag: "/assets/flags/fr.svg" },
};

const LABELS: Record<SiteLocale, string> = {
  it: "Lingua",
  en: "Language",
  es: "Idioma",
  de: "Sprache",
  fr: "Langue",
};

const ORDER: SiteLocale[] = ["it", "en", "es", "de", "fr"];

/**
 * Bandierina della lingua in alto a destra: si apre l'elenco delle 5 lingue e
 * si resta sulla stessa pagina (le pagine non tradotte portano alla home).
 * <details>: tendina accessibile che funziona anche senza JavaScript.
 */
export function LanguageMenu({
  pathname,
  locale,
  tone = "dark",
}: {
  pathname: string;
  locale: SiteLocale;
  /** "dark": su barra scura (header del sito); "light": su fondo chiaro. */
  tone?: "dark" | "light";
}) {
  const current = LANGUAGES[locale];

  return (
    <details
      className={clsx("lang-menu", tone === "light" && "lang-menu-light")}
      key={pathname}
    >
      <summary
        className="lang-menu-trigger"
        aria-label={`${LABELS[locale]}: ${current.name}`}
        title={LABELS[locale]}
      >
        <Image src={current.flag} alt="" width={20} height={14} className="lang-flag" />
        <span aria-hidden>{locale.toUpperCase()}</span>
      </summary>
      <div className="lang-menu-list">
        {ORDER.map((entry) => (
          <Link
            key={entry}
            href={languageSwitchHref(pathname, entry)}
            hrefLang={entry}
            lang={entry}
            aria-current={entry === locale ? "true" : undefined}
            className={clsx("lang-menu-option", entry === locale && "active")}
          >
            <Image src={LANGUAGES[entry].flag} alt="" width={20} height={14} className="lang-flag" />
            <span>{LANGUAGES[entry].name}</span>
          </Link>
        ))}
      </div>
    </details>
  );
}
