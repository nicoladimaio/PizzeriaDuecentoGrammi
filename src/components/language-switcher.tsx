"use client";

import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { LanguageMenu } from "@/components/language-menu";
import type { SiteLocale } from "@/lib/locale-path";

/**
 * La stessa bandierina dell'header, per la barra del menu: lì l'header del
 * sito scorre via e in alto resta solo questa barra.
 */
export function LanguageSwitcher() {
  const locale = useLocale() as SiteLocale;
  const pathname = usePathname();
  return <LanguageMenu pathname={pathname} locale={locale} tone="light" />;
}
