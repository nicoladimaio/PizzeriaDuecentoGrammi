import type { Metadata } from "next";

/**
 * Area riservata: un'icona sua per «Aggiungi a schermata Home» / «Installa app»
 * (Android, Chrome). Si apre direttamente sul pannello, a tutto schermo.
 */
export const metadata: Metadata = {
  applicationName: "Pannello 200g",
  manifest: "/pannello.webmanifest",
  icons: {
    icon: [{ url: "/assets/pannello-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/assets/pannello-512.png", sizes: "512x512", type: "image/png" }],
  },
  // stesse chiavi del layout principale: questi valori vincono
  other: {
    "theme-color": "#f4f7f7",
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-title": "Pannello 200g",
  },
};

export default function RiservatoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
