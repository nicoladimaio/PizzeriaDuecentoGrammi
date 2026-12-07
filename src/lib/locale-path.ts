// Lingua nell'URL: l'italiano sugli indirizzi di sempre (/menu), le altre con
// il prefisso (/en/menu, /en per la home). Le liste ripetono quelle di
// i18n/routing.ts senza importarle: il file gira anche sotto `node --test`.

const LOCALES = ["it", "en", "es", "de", "fr"] as const;
const DEFAULT_LOCALE = "it";
/** Pagine che esistono in tutte le lingue (con le loro sottopagine). */
const TRANSLATED_PATHS = ["/", "/menu", "/prenotazioni"];

export type SiteLocale = (typeof LOCALES)[number];

/** "/en/menu" → { locale: "en", path: "/menu" }; "/menu" → italiano. */
export const splitLocalePath = (
  pathname: string,
): { locale: SiteLocale; path: string } => {
  const [, first, ...rest] = pathname.split("/");
  const prefixed = LOCALES.find(
    (locale) => locale !== DEFAULT_LOCALE && locale === first,
  );
  if (prefixed) {
    return { locale: prefixed, path: `/${rest.join("/")}` };
  }
  return { locale: DEFAULT_LOCALE, path: pathname || "/" };
};

export const withLocale = (path: string, locale: string): string => {
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
};

const isTranslated = (path: string) =>
  TRANSLATED_PATHS.some(
    (entry) => path === entry || (entry !== "/" && path.startsWith(`${entry}/`)),
  );

/** Dove porta la bandierina: stessa pagina nell'altra lingua, o la sua home. */
export const languageSwitchHref = (pathname: string, locale: string): string => {
  const { path } = splitLocalePath(pathname);
  return withLocale(isTranslated(path) ? path : "/", locale);
};
