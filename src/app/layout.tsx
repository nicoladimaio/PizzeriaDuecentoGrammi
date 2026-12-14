import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  Manrope,
  Playfair_Display,
} from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { buildFestiveScript } from "@/lib/festive-season";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";

const headingFont = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-heading",
});

const displayFont = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-display",
});

const bodyFont = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Duecento Grammi | Pizzeria Gourmet a Marcianise",
    template: "%s | Duecento Grammi",
  },
  description:
    "Pizzeria Duecento Grammi - prenotazioni, menu e atmosfera napoletana.",
  applicationName: "Duecento Grammi",
  manifest: "/site.webmanifest",
  openGraph: {
    title: "Duecento Grammi",
    description:
      "Pizzeria Duecento Grammi - prenotazioni, menu e atmosfera napoletana.",
    url: SITE_URL,
    siteName: "Duecento Grammi",
    locale: "it_IT",
    type: "website",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Duecento Grammi - Pizzeria Gourmet a Marcianise",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Duecento Grammi",
    description:
      "Pizzeria Duecento Grammi - prenotazioni, menu e atmosfera napoletana.",
    images: [DEFAULT_OG_IMAGE],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-icon.png", sizes: "512x512", type: "image/png" }],
  },
  other: {
    "theme-color": "#1f3440",
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-title": "Duecento Grammi",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: lo script del tema natalizio aggiunge
    // data-festive a <html> prima che React prenda la pagina.
    <html lang="it" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: buildFestiveScript(process.env.NODE_ENV !== "production"),
          }}
        />
      </head>
      <body
        className={`${headingFont.variable} ${displayFont.variable} ${bodyFont.variable}`}
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
