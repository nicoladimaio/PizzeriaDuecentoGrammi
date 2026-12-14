import { Resend } from "resend";
import type { AppLocale } from "@/i18n/routing";
import { isFestiveDate } from "@/lib/festive-season";
import { getRomeNow } from "@/lib/rome-time";
import {
  PIZZERIA_PHONE,
  formatWhen,
  getReservationTranslator,
  getTableNotices,
} from "@/lib/reservation-i18n";
import {
  ADMIN_RESERVATIONS_URL,
  GOOGLE_REVIEW_URL,
  LOGO_URL,
  SITE_URL,
} from "@/lib/seo";
import {
  ADMIN_PERMISSION_LABELS,
  type AdminPermission,
} from "@/lib/admin-permissions";

// Email al cliente: nella lingua in cui ha prenotato (messages/*.json,
// namespace "Reservation"). Email al proprietario: sempre in italiano.

type NewReservationOwnerEmailParams = {
  customerName: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  notes?: string;
};

type NewReservationCustomerRecapEmailParams = {
  toEmail: string;
  customerName: string;
  date: string;
  time: string;
  guests: number;
  notes?: string;
  locale: AppLocale;
  cancelUrl: string;
};

type CustomerDecisionEmailParams = {
  toEmail: string;
  customerName: string;
  action: "confirmed" | "rejected" | "proposed" | "cancelled";
  date: string;
  time: string;
  guests?: number;
  proposedDate?: string;
  proposedTime?: string;
  ownerResponse?: string;
  proposalAcceptUrl?: string;
  proposalRejectUrl?: string;
  /** Solo per le prenotazioni confermate. */
  cancelUrl?: string;
  locale: AppLocale;
};

type CustomerReminderEmailParams = {
  toEmail: string;
  customerName: string;
  date: string;
  time: string;
  guests: number;
  locale: AppLocale;
  cancelUrl: string;
};

type CustomerReviewRequestEmailParams = {
  toEmail: string;
  customerName: string;
  date: string;
  time: string;
  locale: AppLocale;
};

type OwnerProposalOutcomeEmailParams = {
  code: string;
  customerName: string;
  phone?: string;
  email?: string;
  decision: "accept" | "reject";
  date: string;
  time: string;
  proposedDate?: string;
  proposedTime?: string;
};

type OwnerCustomerCancelledEmailParams = {
  code: string;
  customerName: string;
  phone?: string;
  email?: string;
  date: string;
  time: string;
  guests: number;
};

// Messaggi che il pannello inseriva in automatico quando il proprietario non
// scriveva nulla: non sono una nota vera, quindi non si mostrano al cliente
// (che riceve già il testo standard, tradotto nella sua lingua).
const LEGACY_DEFAULT_NOTES = new Set([
  "Non riusciamo a garantirti il posto prenotato per l'orario richiesto. Ti invitiamo a riprovare con una nuova richiesta.",
  "La tua prenotazione confermata e stata annullata. Se vuoi, contattaci per concordare una nuova disponibilita.",
  "Ti proponiamo un orario alternativo disponibile: se per te va bene, confermalo dal pulsante in email.",
]);

let cachedResend: Resend | null = null;

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variabile ambiente mancante: ${name}`);
  }
  return value;
};

const getResendClient = (): Resend => {
  if (cachedResend) return cachedResend;

  cachedResend = new Resend(requireEnv("RESEND_API_KEY"));
  return cachedResend;
};

const getOwnerEmail = () =>
  process.env.OWNER_EMAIL || "prenotazioni@pizzeriaduecentogrammi.it";

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");

// --- Mattoni HTML comuni -----------------------------------------------------

const wrapEmailLayout = (
  title: string,
  body: string,
  lang: AppLocale = "it",
): string => `
  <div lang="${lang}" style="margin:0;padding:20px;background:#f2f6f8;font-family:Arial,sans-serif;color:#20323c;">
    <table style="width:100%;max-width:640px;margin:0 auto;border-collapse:collapse;background:#ffffff;border:1px solid #d9e5ea;border-radius:14px;overflow:hidden;">
      <tr>
        <td style="padding:18px 20px;background:linear-gradient(140deg,#2f4f60,#203947);color:#eef7fa;text-align:center;">
          <img src="${escapeHtml(LOGO_URL)}" alt="Duecento Grammi" style="display:block;width:110px;max-width:100%;height:auto;margin:0 auto 10px;" />
          <h1 style="margin:0;font-size:20px;line-height:1.2;">${escapeHtml(title)}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:18px 20px;">${body}</td>
      </tr>
    </table>
  </div>
`;

const paragraphHtml = (text: string) =>
  `<p style="margin:0 0 12px;font-size:14px;line-height:1.55;">${text}</p>`;

/** Tabella etichetta/valore. I valori vanno passati già escapati. */
const detailsTableHtml = (rows: Array<[string, string]>) => `
  <table style="width:100%;border-collapse:collapse;font-size:14px;">
    ${rows
      .map(
        ([label, value], index) =>
          `<tr><td style="padding:8px 0;font-weight:700;vertical-align:top;${index === 0 ? "width:38%;" : ""}">${escapeHtml(label)}</td><td style="padding:8px 0;">${value}</td></tr>`,
      )
      .join("")}
  </table>
`;

const buttonHtml = (href: string, label: string, background: string) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 14px;border-radius:8px;background:${background};color:#ffffff;text-decoration:none;font-weight:700;">${escapeHtml(label)}</a>`;

const dashboardButtonHtml = () => `
  <p style="margin:16px 0 0;">
    ${buttonHtml(ADMIN_RESERVATIONS_URL, "Apri dashboard prenotazioni", "#234452")}
  </p>
`;

// --- Email al cliente ---------------------------------------------------------

type CustomerEmailContent = {
  locale: AppLocale;
  customerName: string;
  title: string;
  intro: string;
  rows: Array<[string, string]>;
  /** Avvisi evidenziati sotto i dettagli (es. possibile attesa al tavolo). */
  notices?: string[];
  /** Pulsanti principali (es. accetta/rifiuta proposta). */
  buttons?: Array<{ href: string; label: string; color: string }>;
  cancelUrl?: string;
  /** Riga finale in piccolo, sotto i contatti. */
  footnote?: string;
};

const buildCustomerEmail = ({
  locale,
  customerName,
  title,
  intro,
  rows,
  notices = [],
  buttons = [],
  cancelUrl,
  footnote,
}: CustomerEmailContent) => {
  const t = getReservationTranslator(locale);
  const greeting = t("email.greeting", { name: customerName });
  const contact = t("contact", { phone: PIZZERIA_PHONE });
  // Dall'8 dicembre al 6 gennaio: auguri sotto i contatti.
  const festiveWish = isFestiveDate(getRomeNow().dateKey)
    ? t("email.festiveWish")
    : null;

  const html = wrapEmailLayout(
    title,
    `
    ${paragraphHtml(`${escapeHtml(greeting)}<br />${escapeHtml(intro)}`)}
    ${detailsTableHtml(rows.map(([label, value]) => [label, escapeHtml(value)]))}
    ${notices
      .map(
        (notice) =>
          `<p style="margin:14px 0 0;padding:10px 12px;border-left:4px solid #c8902e;background:#fdf6e9;border-radius:6px;font-size:13px;line-height:1.55;color:#5a4318;">${escapeHtml(notice)}</p>`,
      )
      .join("")}
    ${
      buttons.length > 0
        ? `<p style="margin:16px 0 0;">${buttons
            .map((button) => buttonHtml(button.href, button.label, button.color))
            .join("")}</p>`
        : ""
    }
    ${
      cancelUrl
        ? `<p style="margin:20px 0 8px;font-size:13px;line-height:1.55;color:#4a5d68;">${escapeHtml(t("email.cancelIntro"))}</p>
    <p style="margin:0;">${buttonHtml(cancelUrl, t("email.cancelButton"), "#6b7c85")}</p>`
        : ""
    }
    <p style="margin:20px 0 0;font-size:13px;line-height:1.55;color:#4a5d68;">${escapeHtml(contact)}</p>
    ${
      festiveWish
        ? `<p style="margin:10px 0 0;font-size:14px;line-height:1.55;font-weight:700;color:#8e1c2c;">${escapeHtml(festiveWish)}</p>`
        : ""
    }
    ${
      footnote
        ? `<p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#7a8a93;">${escapeHtml(footnote)}</p>`
        : ""
    }
  `,
    locale,
  );

  const text = [
    greeting,
    intro,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    ...(notices.length > 0 ? ["", ...notices] : []),
    ...(buttons.length > 0
      ? ["", ...buttons.map((button) => `${button.label}: ${button.href}`)]
      : []),
    ...(cancelUrl
      ? ["", t("email.cancelIntro"), `${t("email.cancelButton")}: ${cancelUrl}`]
      : []),
    "",
    contact,
    ...(festiveWish ? [festiveWish] : []),
    ...(footnote ? ["", footnote] : []),
  ].join("\n");

  return { html, text };
};

const guestsAndNotesRows = (
  locale: AppLocale,
  guests: number | undefined,
  notes: string | undefined,
): Array<[string, string]> => {
  const t = getReservationTranslator(locale);
  return [
    ...(typeof guests === "number"
      ? [[t("email.guestsLabel"), String(guests)] as [string, string]]
      : []),
    ...(notes?.trim()
      ? [[t("email.notesLabel"), notes.trim()] as [string, string]]
      : []),
  ];
};

// --- Email al proprietario ------------------------------------------------------

const buildOwnerEmail = (
  title: string,
  intro: string,
  rows: Array<[string, string]>,
) => ({
  html: wrapEmailLayout(
    title,
    `
    ${paragraphHtml(escapeHtml(intro))}
    ${detailsTableHtml(rows.map(([label, value]) => [label, escapeHtml(value)]))}
    ${dashboardButtonHtml()}
  `,
  ),
  text: [
    title,
    intro,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    `Dashboard: ${ADMIN_RESERVATIONS_URL}`,
  ].join("\n"),
});

// --- Invio ------------------------------------------------------------------------

const sendWithResend = async ({
  to,
  subject,
  text,
  html,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> => {
  const resend = getResendClient();
  const from = requireEnv("RESEND_FROM_EMAIL");

  const result = await resend.emails.send({
    from,
    to: [to],
    subject,
    text,
    html,
  });

  if (result.error) {
    throw new Error(result.error.message || "Invio email Resend non riuscito.");
  }
};

export const sendOwnerNewReservationEmail = async (
  params: NewReservationOwnerEmailParams,
): Promise<void> => {
  const { html, text } = buildOwnerEmail(
    "Nuova prenotazione",
    "Hai ricevuto una nuova richiesta di prenotazione.",
    [
      ["Nome cliente", params.customerName],
      ["Telefono", params.phone || "-"],
      ["Data e ora", formatWhen(params.date, params.time, "it")],
      ["Numero persone", String(params.guests)],
      ["Note", params.notes || "-"],
    ],
  );

  await sendWithResend({
    to: getOwnerEmail(),
    subject: "Nuova prenotazione - Duecento Grammi",
    text,
    html,
  });
};

export const sendCustomerReservationRecapEmail = async (
  params: NewReservationCustomerRecapEmailParams,
): Promise<void> => {
  const t = getReservationTranslator(params.locale);
  const { html, text } = buildCustomerEmail({
    locale: params.locale,
    customerName: params.customerName,
    title: t("email.recap.title"),
    intro: t("email.recap.intro"),
    rows: [
      [
        t("email.requestedLabel"),
        formatWhen(params.date, params.time, params.locale),
      ],
      ...guestsAndNotesRows(params.locale, params.guests, params.notes),
    ],
    cancelUrl: params.cancelUrl,
  });

  await sendWithResend({
    to: params.toEmail,
    subject: t("email.recap.subject"),
    text,
    html,
  });
};

export const sendCustomerDecisionEmail = async (
  params: CustomerDecisionEmailParams,
): Promise<void> => {
  const t = getReservationTranslator(params.locale);
  const key = params.action;
  const isProposal = params.action === "proposed";

  const ownerNote = params.ownerResponse?.trim() ?? "";
  const showOwnerNote = ownerNote !== "" && !LEGACY_DEFAULT_NOTES.has(ownerNote);

  const rows: Array<[string, string]> = isProposal
    ? [
        [
          t("email.proposedLabel"),
          formatWhen(
            params.proposedDate || params.date,
            params.proposedTime || params.time,
            params.locale,
          ),
        ],
        [
          t("email.requestedLabel"),
          formatWhen(params.date, params.time, params.locale),
        ],
      ]
    : [[t("email.whenLabel"), formatWhen(params.date, params.time, params.locale)]];

  if (params.action === "confirmed") {
    rows.push(...guestsAndNotesRows(params.locale, params.guests, undefined));
  }
  if (showOwnerNote) {
    rows.push([t("email.ownerNoteLabel"), ownerNote]);
  }

  const buttons =
    isProposal && params.proposalAcceptUrl && params.proposalRejectUrl
      ? [
          {
            href: params.proposalAcceptUrl,
            label: t("email.proposed.acceptButton"),
            color: "#166534",
          },
          {
            href: params.proposalRejectUrl,
            label: t("email.proposed.rejectButton"),
            color: "#b42318",
          },
        ]
      : [];

  const { html, text } = buildCustomerEmail({
    locale: params.locale,
    customerName: params.customerName,
    title: t(`email.${key}.title`),
    intro: t(`email.${key}.intro`),
    rows,
    notices:
      params.action === "confirmed"
        ? getTableNotices(params.date, params.locale)
        : undefined,
    buttons,
    cancelUrl: params.action === "confirmed" ? params.cancelUrl : undefined,
  });

  await sendWithResend({
    to: params.toEmail,
    subject: t(`email.${key}.subject`),
    text,
    html,
  });
};

export const sendCustomerReminderEmail = async (
  params: CustomerReminderEmailParams,
): Promise<void> => {
  const t = getReservationTranslator(params.locale);
  const { html, text } = buildCustomerEmail({
    locale: params.locale,
    customerName: params.customerName,
    title: t("email.reminder.title"),
    intro: t("email.reminder.intro"),
    rows: [
      [
        t("email.whenLabel"),
        formatWhen(params.date, params.time, params.locale),
      ],
      ...guestsAndNotesRows(params.locale, params.guests, undefined),
    ],
    notices: getTableNotices(params.date, params.locale),
    cancelUrl: params.cancelUrl,
  });

  await sendWithResend({
    to: params.toEmail,
    subject: t("email.reminder.subject"),
    text,
    html,
  });
};

export const sendCustomerReviewRequestEmail = async (
  params: CustomerReviewRequestEmailParams,
): Promise<void> => {
  const t = getReservationTranslator(params.locale);
  const { html, text } = buildCustomerEmail({
    locale: params.locale,
    customerName: params.customerName,
    title: t("email.review.title"),
    intro: t("email.review.intro"),
    rows: [
      [
        t("email.whenLabel"),
        formatWhen(params.date, params.time, params.locale),
      ],
    ],
    buttons: [
      {
        href: GOOGLE_REVIEW_URL,
        label: t("email.review.button"),
        color: "#234452",
      },
    ],
    footnote: t("email.review.footnote"),
  });

  await sendWithResend({
    to: params.toEmail,
    subject: t("email.review.subject"),
    text,
    html,
  });
};

export const sendOwnerProposalOutcomeEmail = async (
  params: OwnerProposalOutcomeEmailParams,
): Promise<void> => {
  const accepted = params.decision === "accept";
  const finalDate = accepted ? params.proposedDate || params.date : params.date;
  const finalTime = accepted ? params.proposedTime || params.time : params.time;

  const { html, text } = buildOwnerEmail(
    accepted ? "Proposta accettata" : "Proposta rifiutata",
    accepted
      ? "Il cliente ha accettato il nuovo orario proposto: la prenotazione è confermata."
      : "Il cliente ha rifiutato il nuovo orario proposto: la prenotazione non è confermata.",
    [
      ["Codice", params.code],
      ["Cliente", params.customerName],
      ["Telefono", params.phone || "-"],
      ["Email", params.email || "-"],
      [
        accepted ? "Data e ora" : "Data e ora richieste",
        formatWhen(finalDate, finalTime, "it"),
      ],
    ],
  );

  await sendWithResend({
    to: getOwnerEmail(),
    subject: `Esito proposta ${accepted ? "accettata" : "rifiutata"} - ${params.code}`,
    text,
    html,
  });
};

export const sendOwnerCustomerCancelledEmail = async (
  params: OwnerCustomerCancelledEmailParams,
): Promise<void> => {
  const { html, text } = buildOwnerEmail(
    "Prenotazione annullata dal cliente",
    "Il cliente ha annullato la prenotazione dal link nell'email: il tavolo è di nuovo libero.",
    [
      ["Codice", params.code],
      ["Cliente", params.customerName],
      ["Telefono", params.phone || "-"],
      ["Email", params.email || "-"],
      ["Data e ora", formatWhen(params.date, params.time, "it")],
      ["Numero persone", String(params.guests)],
    ],
  );

  await sendWithResend({
    to: getOwnerEmail(),
    subject: `Prenotazione annullata dal cliente - ${params.code}`,
    text,
    html,
  });
};

// --- Invito a un nuovo utente dell'area riservata ------------------------------

type StaffInviteEmailParams = {
  toEmail: string;
  name: string;
  /** Link Firebase per scegliere la password. */
  link: string;
  perms: AdminPermission[];
};

export const sendStaffInviteEmail = async (
  params: StaffInviteEmailParams,
): Promise<void> => {
  const loginUrl = `${SITE_URL}/riservato/accesso-200g`;
  const permsText = params.perms
    .map((permission) => ADMIN_PERMISSION_LABELS[permission].label)
    .join(", ");
  const greeting = `Ciao ${params.name},`;
  const intro =
    "sei stato aggiunto all'area riservata del sito Duecento Grammi. Per entrare scegli prima la tua password dal pulsante qui sotto.";
  const note =
    "Il link per la password scade dopo un po' di tempo: se non funziona più, chiedi al titolare di rimandarti l'invito.";

  const html = wrapEmailLayout(
    "Accesso all'area riservata",
    `${paragraphHtml(`${escapeHtml(greeting)}<br />${escapeHtml(intro)}`)}
    ${detailsTableHtml([
      ["Email di accesso", escapeHtml(params.toEmail)],
      ["Cosa puoi fare", escapeHtml(permsText)],
    ])}
    <p style="margin:16px 0 0;">${buttonHtml(params.link, "Scegli la password", "#234452")}</p>
    ${paragraphHtml(`Poi entra da: <a href="${escapeHtml(loginUrl)}">${escapeHtml(loginUrl)}</a>`)}
    <p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#7a8a93;">${escapeHtml(note)}</p>`,
  );

  const text = [
    greeting,
    intro,
    "",
    `Email di accesso: ${params.toEmail}`,
    `Cosa puoi fare: ${permsText}`,
    "",
    `Scegli la password: ${params.link}`,
    `Poi entra da: ${loginUrl}`,
    "",
    note,
  ].join("\n");

  await sendWithResend({
    to: params.toEmail,
    subject: "Accesso all'area riservata Duecento Grammi",
    text,
    html,
  });
};

// --- Password dimenticata --------------------------------------------------

export const sendStaffPasswordResetEmail = async (params: {
  toEmail: string;
  name: string;
  /** Pagina del sito per scegliere la nuova password. */
  link: string;
}): Promise<void> => {
  const greeting = `Ciao ${params.name},`;
  const intro =
    "hai chiesto di cambiare la password dell'area riservata di Duecento Grammi. Sceglila dal pulsante qui sotto.";
  const note =
    "Se non sei stato tu, ignora questa email: la password resta quella di prima. Il link scade dopo un po' di tempo.";

  const html = wrapEmailLayout(
    "Nuova password",
    `${paragraphHtml(`${escapeHtml(greeting)}<br />${escapeHtml(intro)}`)}
    <p style="margin:16px 0 0;">${buttonHtml(params.link, "Scegli la nuova password", "#234452")}</p>
    <p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#7a8a93;">${escapeHtml(note)}</p>`,
  );

  const text = [
    greeting,
    intro,
    "",
    `Scegli la nuova password: ${params.link}`,
    "",
    note,
  ].join("\n");

  await sendWithResend({
    to: params.toEmail,
    subject: "Nuova password per l'area riservata Duecento Grammi",
    text,
    html,
  });
};
