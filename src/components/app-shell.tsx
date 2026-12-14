"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { FESTIVE_ATTRIBUTE, isFestiveDate } from "@/lib/festive-season";
import { splitLocalePath } from "@/lib/locale-path";
import { getRomeNow } from "@/lib/rome-time";

// Tema natalizio: lo accende lo script nel <head> (layout radice). Qui lo si
// ricalcola a ogni cambio di pagina, così passando al pannello si spegne, e in
// sviluppo torna dopo il doppio montaggio di React.
const isFestiveNow = () => {
  if (process.env.NODE_ENV !== "production") {
    try {
      const forced = sessionStorage.getItem("festa");
      if (forced === "1") return true;
      if (forced === "0") return false;
    } catch {}
  }
  return isFestiveDate(getRomeNow().dateKey);
};

// Nella home l'header compare solo dopo aver scorso un po' (sopra c'è il video).
const subscribeToScroll = (onChange: () => void) => {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
};
const isScrolledPastTop = () => window.scrollY > 40;
const isScrolledOnServer = () => false;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isReservedArea = pathname.startsWith("/riservato");
  // La home è "/" in italiano e "/en", "/fr"... nelle altre lingue.
  const isHome = splitLocalePath(pathname).path === "/";
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    isScrolledPastTop,
    isScrolledOnServer,
  );
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute(
      FESTIVE_ATTRIBUTE,
      !isReservedArea && isFestiveNow(),
    );
  }, [isReservedArea]);
  const homeHeaderClassName = isHome
    ? `topbar-home-reveal${scrolled ? " visible" : ""}`
    : undefined;

  return (
    <>
      {!isReservedArea ? <SiteHeader className={homeHeaderClassName} /> : null}
      {children}
    </>
  );
}
