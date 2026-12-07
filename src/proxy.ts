import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Solo le pagine tradotte (vedi LOCALIZED_PATHS), con o senza prefisso lingua.
  // Privacy, area riservata e API non passano di qui.
  matcher: [
    "/",
    "/menu",
    "/prenotazioni",
    "/prenotazioni/:path*",
    "/(it|en|es|de|fr)",
    "/(it|en|es|de|fr)/menu",
    "/(it|en|es|de|fr)/prenotazioni",
    "/(it|en|es|de|fr)/prenotazioni/:path*",
  ],
};
