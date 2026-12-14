import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomeHeroVideo } from "@/components/home-hero-video";
import { FestiveHours } from "@/components/festive-hours";
import { FestiveSnow } from "@/components/festive-snow";
import { HomeFeaturedStrip } from "@/components/home-featured-strip";
import { OpeningStatus } from "@/components/opening-status";
import { serializeJsonLd } from "@/lib/menu-structured-data";
import {
  describeClosedDays,
  describeWorkingDays,
  formatMinutes,
  listUpcomingExceptions,
} from "@/lib/opening-hours";
import { pickFestiveExceptions } from "@/lib/festive-season";
import { getFeaturedDishes } from "@/lib/public-menu";
import {
  buildRestaurantJsonLd,
  getFestiveHoursState,
  getOpeningHours,
} from "@/lib/restaurant-info";
import { getRomeNow } from "@/lib/rome-time";
import { buildPageMetadata } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

// Piatti in evidenza e orari: aggiornati subito dal pannello admin, e
// comunque ogni 10 minuti (vedi lib/public-menu.ts e lib/restaurant-info.ts).
export const revalidate = 600;

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return buildPageMetadata({
    title: t("homeTitle"),
    description: t("homeDescription"),
    path: "/",
    locale,
    locales: routing.locales,
  });
}

export default async function HomePage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Home");

  const [featured, hours, festiveState] = await Promise.all([
    getFeaturedDishes(locale),
    getOpeningHours(),
    getFestiveHoursState(),
  ]);
  const today = getRomeNow().dateKey;
  const featuredDishes = featured ?? [];
  const closedDays = hours ? describeClosedDays(hours.workingDays, locale) : "";
  // Prossimo mese, al massimo 5 righe: il piè di pagina resta corto.
  const exceptions = hours
    ? listUpcomingExceptions(hours, today, 30, locale).slice(0, 5)
    : [];
  const festiveDays = hours
    ? pickFestiveExceptions(
        today,
        festiveState,
        hours.holidays,
        hours.specialOpenings,
      )
    : [];

  return (
    <main className="home-immersive">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildRestaurantJsonLd(hours)),
        }}
      />
      <section className="hero hero-home-minimal">
        <HomeHeroVideo
          src="/assets/video_homepage.mp4"
          poster="/assets/video_homepage_poster.jpg"
        />
        <div className="hero-overlay" />
        <FestiveSnow />
        <div className="container hero-content hero-content-home">
          <Image
            src="/assets/Centro.png"
            alt="Duecento Grammi"
            width={380}
            height={380}
            sizes="(max-width: 760px) 76vw, 380px"
            quality={100}
            priority
            className="home-brand-logo-reveal"
          />
          <p className="home-tagline">
            <span className="festive-hide">{t("tagline")}</span>
            <span className="festive-only">{t("festiveTagline")}</span>
          </p>
          <div className="hero-actions home-cta-row">
            <Link href="/menu" className="btn-primary home-cta home-cta-menu">
              {t("menu")}
            </Link>
            <Link
              href="/prenotazioni"
              className="btn-secondary home-cta home-cta-booking"
            >
              {t("book")}
            </Link>
          </div>
        </div>
      </section>

      <section className="home-signature-section">
        <div className="container">
          <FestiveHours
            days={festiveDays}
            locale={locale}
            labels={{
              title: t("festiveHoursTitle"),
              book: t("festiveHoursBook"),
              closed: t("festiveClosed"),
              open: t("festiveOpen"),
            }}
          />
          <div className="home-section-head">
            <h2>{t("signatures")}</h2>
          </div>
          <HomeFeaturedStrip
            items={featuredDishes}
            labels={{
              list: t("signatures"),
              previous: t("previous"),
              next: t("next"),
              empty: t("empty"),
            }}
          />
          <div className="home-signature-cta-wrap">
            <Link href="/menu" className="btn-primary home-cta home-cta-menu">
              {t("discoverMenu")}
            </Link>
          </div>
        </div>
      </section>

      <footer className="home-footer-minimal">
        <div className="container home-footer-minimal-grid">
          <article className="home-footer-minimal-block home-footer-minimal-block-contacts">
            <p className="home-footer-minimal-label">{t("contacts")}</p>
            <p className="home-footer-line">
              <span className="home-footer-line-icon" aria-hidden>
                <svg viewBox="0 0 24 24" role="img">
                  <path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z" />
                  <circle cx="12" cy="11" r="2.3" />
                </svg>
              </span>
              <a
                className="home-address-link"
                href="https://maps.google.com/?q=Viale+Europa+30+Marcianise"
                target="_blank"
                rel="noreferrer"
              >
                Viale Europa 30, Marcianise (CE)
              </a>
            </p>
            <p className="home-footer-line">
              <span className="home-footer-line-icon" aria-hidden>
                <svg viewBox="0 0 24 24" role="img">
                  <path d="M6.7 4.8c.3-.7 1-.9 1.6-.7l2.2.7c.6.2.9.8.8 1.4l-.4 2c-.1.4 0 .8.3 1.1l2.8 2.8c.3.3.7.4 1.1.3l2-.4c.6-.1 1.2.2 1.4.8l.7 2.2c.2.6 0 1.3-.7 1.6l-1.5.8c-.8.4-1.8.5-2.7.2-2.3-.7-4.4-2.2-6.2-4S5 9.1 4.3 6.8c-.3-.9-.2-1.9.2-2.7l.8-1.5z" />
                </svg>
              </span>
              <a href="tel:+390823833221">0823 833221</a>
            </p>
            <p className="home-footer-line">
              <span className="home-footer-line-icon" aria-hidden>
                <svg viewBox="0 0 24 24" role="img">
                  <rect x="3.5" y="6" width="17" height="12" rx="2" />
                  <path d="M4.5 7l7.5 6 7.5-6" />
                </svg>
              </span>
              <a href="mailto:info@pizzeriaduecentogrammi.it">info@pizzeriaduecentogrammi.it</a>
            </p>
          </article>

          <article className="home-footer-minimal-block home-footer-minimal-block-hours">
            <p className="home-footer-minimal-label">{t("hours")}</p>
            <p className="home-footer-line">
              <span className="home-footer-line-icon" aria-hidden>
                <svg viewBox="0 0 24 24" role="img">
                  <circle cx="12" cy="12" r="8" />
                  <path d="M12 7v5l3.2 2" />
                </svg>
              </span>
              {hours ? (
                <span className="home-footer-hours">
                  <OpeningStatus hours={hours} locale={locale} />
                  <span>
                    {describeWorkingDays(hours.workingDays, locale)} ·{" "}
                    {formatMinutes(hours.openMinutes)} -{" "}
                    {formatMinutes(hours.closeMinutes)}
                  </span>
                  {closedDays ? (
                    <span className="home-footer-closed">{closedDays}</span>
                  ) : null}
                  {exceptions.length > 0 ? (
                    <span className="home-footer-special">
                      <span className="home-footer-special-title">
                        {t("specialDates")}
                      </span>
                      {exceptions.map((item) => (
                        <span
                          key={item.start}
                          className={`home-footer-special-row is-${item.kind}`}
                        >
                          <span>{item.label}</span>
                          <b>
                            {item.kind === "closed"
                              ? t("festiveClosed")
                              : t("festiveOpen")}
                          </b>
                        </span>
                      ))}
                    </span>
                  ) : null}
                </span>
              ) : (
                <a href="tel:+390823833221">{t("callForHours")}</a>
              )}
            </p>
          </article>

          <article className="home-footer-minimal-block home-footer-minimal-block-social">
            <p className="home-footer-minimal-label">{t("follow")}</p>
            <div className="home-footer-social-icons" aria-label="Social">
              <a
                href="https://www.instagram.com/duecento_grammi/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="social-icon instagram"
              >
                <svg viewBox="0 0 24 24" role="img" aria-hidden>
                  <rect x="4.2" y="4.2" width="15.6" height="15.6" rx="4.6" />
                  <circle cx="12" cy="12" r="3.5" />
                  <circle cx="16.9" cy="7.2" r="1" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/duecentogrammipizzeria/"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="social-icon facebook"
              >
                <svg viewBox="0 0 24 24" role="img" aria-hidden>
                  <path d="M13.5 20v-6h2.2l0.3-2.5h-2.5V10c0-0.8 0.2-1.3 1.3-1.3H16V6.4c-0.2 0-0.9-0.1-1.8-0.1-1.8 0-3.1 1.1-3.1 3.1v2.1H9v2.5h2.1v6h2.4z" />
                </svg>
              </a>
              <a
                href="https://wa.me/393533386611"
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="social-icon whatsapp"
              >
                <svg viewBox="0 0 24 24" role="img" aria-hidden>
                  <path d="M12 4a8 8 0 0 0-6.9 12.1L4 20l3.9-1A8 8 0 1 0 12 4z" />
                  <path d="M9.2 9.1c0.2-0.4 0.4-0.4 0.6-0.4h0.5c0.2 0 0.4 0.1 0.5 0.4l0.4 1c0.1 0.2 0.1 0.4 0 0.6l-0.3 0.5c-0.1 0.2 0 0.3 0.1 0.4 0.4 0.7 1 1.3 1.7 1.7 0.2 0.1 0.3 0.1 0.4 0l0.5-0.3c0.2-0.1 0.4-0.1 0.6 0l1 0.4c0.3 0.1 0.4 0.3 0.4 0.5v0.5c0 0.2 0 0.4-0.4 0.6-0.3 0.2-0.9 0.4-1.4 0.2-1.8-0.5-3.9-2.5-4.4-4.4-0.2-0.5 0-1.1 0.2-1.4z" />
                </svg>
              </a>
            </div>
          </article>
        </div>

        <div className="container home-footer-signature">
          <span className="home-footer-signature-left">Duecento Grammi</span>
          <Image
            src="/assets/logo1_hq.png"
            alt="Duecento Grammi"
            width={20}
            height={30}
            className="home-footer-signature-logo-center"
          />
          <span className="home-footer-signature-right">Marcianise</span>
        </div>
      </footer>
    </main>
  );
}
