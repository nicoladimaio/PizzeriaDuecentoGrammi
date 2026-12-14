import type { Metadata } from "next";
import NextLink from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  BOOKING_TERMS_PATH,
  PRIVACY_POLICY_PATH,
} from "@/lib/reservation-policies";

// Ghirlanda di lucine ferme per il tema natalizio: filo a festone (curva da
// (4,4) a (236,4) passando sotto, controllo in (120,34)) e lampadine lungo il filo.
const GARLAND_COLORS = ["#c22f44", "#d9b46a", "#3f6f6b"];
const GARLAND_BULBS = Array.from({ length: 9 }, (_, index) => {
  const t = (index + 1) / 10;
  const u = 1 - t;
  return {
    x: u * u * 4 + 2 * u * t * 120 + t * t * 236,
    y: u * u * 4 + 2 * u * t * 34 + t * t * 4,
    color: GARLAND_COLORS[index % GARLAND_COLORS.length],
  };
});

function FestiveGarland() {
  return (
    <svg
      className="festive-garland festive-only"
      viewBox="0 0 240 28"
      aria-hidden
    >
      <path
        d="M4 4Q120 34 236 4"
        fill="none"
        stroke="#3f6f6b"
        strokeWidth="1.5"
      />
      {GARLAND_BULBS.map((bulb) => (
        <g key={bulb.x} transform={`translate(${bulb.x.toFixed(1)} ${bulb.y.toFixed(1)})`}>
          <rect x="-1.6" y="0" width="3.2" height="2.6" rx="0.6" fill="#55636b" />
          <ellipse cx="0" cy="6.2" rx="3" ry="4" fill={bulb.color} />
        </g>
      ))}
    </svg>
  );
}

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("confirmedTitle") };
}

export default async function BookingConfirmedPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("BookingConfirmed");

  return (
    <main className="page-main booking-confirm-page">
      <div className="container booking-confirm-wrap">
        <section className="card-block booking-confirm-card">
          <FestiveGarland />
          <p className="booking-confirm-kicker">{t("kicker")}</p>
          <h1>{t("title")}</h1>
          <p className="section-subtitle">
            {t("text")}
            <span className="festive-only">
              {" "}
              <span className="festive-wish">{t("festiveWish")}</span>
            </span>
          </p>
          <div className="booking-confirm-actions">
            <NextLink href="/" className="btn-secondary admin-modal-btn">
              {t("home")}
            </NextLink>
            <Link href="/prenotazioni" className="btn-primary">
              {t("newBooking")}
            </Link>
          </div>
          <p className="booking-confirm-legal">
            {t.rich("legal", {
              privacy: (chunks) => (
                <NextLink href={PRIVACY_POLICY_PATH}>{chunks}</NextLink>
              ),
              terms: (chunks) => (
                <NextLink href={BOOKING_TERMS_PATH}>{chunks}</NextLink>
              ),
            })}
          </p>
        </section>
      </div>
    </main>
  );
}
