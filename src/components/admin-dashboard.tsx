"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onIdTokenChanged } from "firebase/auth";
import { collection, onSnapshot } from "firebase/firestore";
import { getClientDb } from "@/lib/firebase";
import { getClientAuth } from "@/lib/firebase-auth";
import {
  hasAnyPermission,
  type AdminPermission,
} from "@/lib/admin-permissions";
import {
  getUserPermissions,
  isAdminSessionExpired,
  markAdminActivity,
  signOutAdmin,
  isAdminLoggingOut,
  markAdminLoggingOut,
  resetAdminLoggingOut,
} from "@/lib/admin-session";
import { AdminMenuPanel } from "@/components/admin-menu-panel";
import { AdminReservationsPanel } from "@/components/admin-reservations-panel";
import { AdminUsersPanel } from "@/components/admin-users-panel";
import type { SettingsLeaveGuard } from "@/components/admin-reservations/types";
import type { ReservationSettings, ReservationStatus } from "@/types/reservation";
import { defaultSettings } from "@/components/admin-reservations/settings";
import {
  canOpenSection,
  sectionTitle,
  type AdminSection,
} from "@/lib/admin-nav";

type ReservationSummary = {
  date?: unknown;
  time?: unknown;
  status?: unknown;
  guests?: unknown;
};

type MenuEntrySummary = {
  visible?: unknown;
};

// Ogni quanto controllare, a pagina aperta, se l'admin è inattivo da troppo.
const INACTIVITY_CHECK_MS = 60 * 1000;
// Ogni quanto rinnovare il token: così permessi cambiati o account
// disattivato dal titolare valgono entro pochi minuti anche a pagina aperta.
const TOKEN_REFRESH_MS = 5 * 60 * 1000;
const LOGIN_PATH = "/riservato/accesso-200g";
const todayKey = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDashboardDate = () =>
  new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

function AdminNavIcon({ icon }: { icon: AdminSection }) {
  const commonProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "admin-bottom-icon-svg",
    "aria-hidden": true,
  };

  if (icon === "home") {
    return (
      <svg {...commonProps}>
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
        <path d="M9.5 21v-6h5v6" />
      </svg>
    );
  }

  if (icon === "reservations") {
    return (
      <svg {...commonProps}>
        <rect x="4" y="5" width="16" height="15" rx="2.5" />
        <path d="M8 3.5v3" />
        <path d="M16 3.5v3" />
        <path d="M4 9.5h16" />
        <path d="M8 13h3" />
        <path d="M8 16.5h6" />
      </svg>
    );
  }

  if (icon === "menu") {
    return (
      <svg {...commonProps}>
        <path d="M5 4.5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z" />
        <path d="M8 8h8" />
        <path d="M8 12h8" />
        <path d="M8 16h5" />
      </svg>
    );
  }

  if (icon === "users") {
    return (
      <svg {...commonProps}>
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
        <circle cx="17" cy="9" r="2.4" />
        <path d="M15.8 14.3c2.3.2 4 1.8 4.7 4.7" />
      </svg>
    );
  }

  return (
    <svg {...commonProps}>
      <path d="M15.4 8.6l-.6-1.45-1.5.2-.95-1.15-1.15.95-1.45-.6-.6 1.45-1.5.2.2 1.5-1.15.95.95 1.15-.6 1.45 1.45.6.2 1.5 1.5-.2.95 1.15 1.15-.95 1.45.6.6-1.45 1.5-.2-.2-1.5 1.15-.95-.95-1.15.6-1.45-1.45-.6-.2-1.5Z" />
    </svg>
  );
}

export function AdminDashboard({
  initialSection,
  highlightedCode,
}: {
  initialSection?: AdminSection;
  highlightedCode?: string;
}) {
  const router = useRouter();
  const [booting, setBooting] = useState(true);
  const [perms, setPerms] = useState<AdminPermission[]>([]);
  const [userName, setUserName] = useState("");
  const [activeSection, setActiveSection] = useState<AdminSection>(
    initialSection ?? "home",
  );
  const [reservations, setReservations] = useState<ReservationSummary[]>([]);
  const [visibleMenuItemsCount, setVisibleMenuItemsCount] = useState(0);
  const [visibleMenuCategoriesCount, setVisibleMenuCategoriesCount] =
    useState(0);
  const [menuIngredientsCount, setMenuIngredientsCount] = useState(0);
  const [reservationSettings, setReservationSettings] = useState<ReservationSettings>(
    defaultSettings,
  );
  const [settingsLeaveGuard, setSettingsLeaveGuard] =
    useState<SettingsLeaveGuard | null>(null);
  const [pendingSectionChange, setPendingSectionChange] =
    useState<AdminSection | null>(null);
  const [showUnsavedSettingsModal, setShowUnsavedSettingsModal] =
    useState(false);
  const [leavingAfterSave, setLeavingAfterSave] = useState(false);
  const [pendingLogout, setPendingLogout] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  useEffect(() => {
    const auth = getClientAuth();
    let active = true;

    const leave = () => {
      // Durante un Esci la navigazione la fa solo onLogout.
      if (isAdminLoggingOut()) return;
      setBooting(false);
      router.replace(LOGIN_PATH);
    };

    const resolveCurrentSession = async () => {
      try {
        if (typeof auth.authStateReady === "function") {
          await auth.authStateReady();
        }
      } catch {
        // Ignore and fall back to the auth listener below.
      }

      if (!active) return;

      const user = auth.currentUser;
      if (!user) {
        leave();
        return;
      }

      if (isAdminSessionExpired()) {
        await signOutAdmin(auth);
        router.replace(LOGIN_PATH);
        return;
      }

      // Token rinnovato dal server: permessi aggiornati, e se l'account è
      // stato disattivato il rinnovo fallisce e si esce.
      const currentPerms = await getUserPermissions(user, true);
      if (!active) return;
      if (currentPerms.length === 0) {
        await signOutAdmin(auth);
        router.replace(LOGIN_PATH);
        return;
      }

      markAdminActivity(true);
      setPerms(currentPerms);
      // Sezione non (più) permessa, es. dall'URL o permesso tolto: home.
      setActiveSection((current) =>
        canOpenSection(currentPerms, current) ? current : "home",
      );
      setUserName(user.displayName ?? "");
      setBooting(false);
    };

    void resolveCurrentSession();

    // Scatta a ogni nuovo token (login, rinnovo, uscita): tiene aggiornati
    // i permessi mostrati.
    const unsubscribeAuth = onIdTokenChanged(auth, async (user) => {
      if (!user) {
        leave();
        return;
      }
      const currentPerms = await getUserPermissions(user);
      if (!active) return;
      if (currentPerms.length === 0) {
        await signOutAdmin(auth);
        router.replace(LOGIN_PATH);
        return;
      }
      setPerms(currentPerms);
      // Sezione non (più) permessa, es. dall'URL o permesso tolto: home.
      setActiveSection((current) =>
        canOpenSection(currentPerms, current) ? current : "home",
      );
      setUserName(user.displayName ?? "");
    });

    const refreshId = setInterval(() => {
      const user = auth.currentUser;
      if (!user) return;
      if (isAdminLoggingOut()) return;
      user.getIdToken(true).catch(async () => {
        // Sessione revocata o account disattivato.
        await signOutAdmin(auth);
        router.replace(LOGIN_PATH);
      });
    }, TOKEN_REFRESH_MS);

    return () => {
      active = false;
      clearInterval(refreshId);
      unsubscribeAuth();
    };
  }, [router]);

  const canReservations = perms.includes("reservations");
  const canMenu = perms.includes("menu");
  const canReadSettings = hasAnyPermission(perms, ["reservations", "settings"]);

  useEffect(() => {
    if (booting) return;

    const auth = getClientAuth();

    // L'ultima attività è salvata nel browser (lib/admin-session): così il
    // limite vale anche se la scheda viene chiusa o il telefono la sospende.
    const expireIfInactive = () => {
      if (!isAdminSessionExpired()) return false;
      void signOutAdmin(auth).then(() =>
        router.replace(LOGIN_PATH),
      );
      return true;
    };

    const onActivity = () => {
      if (!expireIfInactive()) markAdminActivity();
    };

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "mousemove",
      "touchstart",
      "scroll",
    ];

    events.forEach((eventName) => {
      window.addEventListener(eventName, onActivity, {
        passive: true,
      });
    });

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        expireIfInactive();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    const intervalId = setInterval(expireIfInactive, INACTIVITY_CHECK_MS);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      events.forEach((eventName) => {
        window.removeEventListener(eventName, onActivity);
      });
    };
  }, [booting, router]);

  useEffect(() => {
    if (!canReservations) return;
    const db = getClientDb();
    const unsubscribe = onSnapshot(
      collection(db, "reservations"),
      (snapshot) => {
        setReservations(
          snapshot.docs.map((doc) => doc.data() as ReservationSummary),
        );
      },
      () => {
        setReservations([]);
      },
    );

    return () => unsubscribe();
  }, [canReservations]);

  useEffect(() => {
    if (booting || !canReadSettings) return;

    let ignore = false;

    const loadReservationSettings = async () => {
      try {
        const auth = getClientAuth();
        if (typeof auth.authStateReady === "function") {
          await auth.authStateReady();
        }

        const user = auth.currentUser;
        if (!user) {
          if (!ignore) {
            setReservationSettings(defaultSettings);
          }
          return;
        }

        const token = await user.getIdToken();
        const response = await fetch("/api/admin/reservations/settings", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = (await response.json()) as {
          settings?: ReservationSettings;
        };

        if (!ignore && response.ok && data.settings) {
          setReservationSettings(data.settings);
        }
      } catch {
        if (!ignore) {
          setReservationSettings(defaultSettings);
        }
      }
    };

    void loadReservationSettings();
    return () => {
      ignore = true;
    };
  }, [booting, canReadSettings]);

  useEffect(() => {
    if (!canMenu) return;
    const db = getClientDb();
    const unsubscribe = onSnapshot(
      collection(db, "menu_items"),
      (snapshot) => {
        setVisibleMenuItemsCount(
          snapshot.docs.filter(
            (doc) => (doc.data() as MenuEntrySummary).visible !== false,
          ).length,
        );
      },
      () => {
        setVisibleMenuItemsCount(0);
      },
    );

    return () => unsubscribe();
  }, [canMenu]);

  useEffect(() => {
    if (!canMenu) return;
    const db = getClientDb();
    const unsubscribe = onSnapshot(
      collection(db, "menu_categories"),
      (snapshot) => {
        setVisibleMenuCategoriesCount(
          snapshot.docs.filter(
            (doc) => (doc.data() as MenuEntrySummary).visible !== false,
          ).length,
        );
      },
      () => {
        setVisibleMenuCategoriesCount(0);
      },
    );

    return () => unsubscribe();
  }, [canMenu]);

  useEffect(() => {
    if (!canMenu) return;
    const db = getClientDb();
    const unsubscribe = onSnapshot(
      collection(db, "menu_ingredients"),
      (snapshot) => {
        setMenuIngredientsCount(snapshot.size);
      },
      () => {
        setMenuIngredientsCount(0);
      },
    );

    return () => unsubscribe();
  }, [canMenu]);

  // Unica uscita volontaria: sempre alla pagina di accesso, senza che il
  // controllo della sessione navighi altrove nello stesso momento.
  const onLogout = async () => {
    if (isAdminLoggingOut()) return;
    markAdminLoggingOut();
    setLogoutError(null);
    try {
      await signOutAdmin(getClientAuth());
      router.replace(LOGIN_PATH);
    } catch {
      resetAdminLoggingOut();
      setLogoutError("Uscita non riuscita, riprova.");
    }
  };

  const finishPendingLeave = async () => {
    const nextSection = pendingSectionChange;
    const shouldLogout = pendingLogout;

    setShowUnsavedSettingsModal(false);
    setPendingSectionChange(null);
    setPendingLogout(false);

    if (nextSection) {
      setActiveSection(nextSection);
      return;
    }

    if (shouldLogout) {
      await onLogout();
    }
  };

  const attemptLeaveSettings = (options: {
    nextSection?: AdminSection;
    logout?: boolean;
  }) => {
    const hasUnsavedChanges = settingsLeaveGuard?.hasUnsavedChanges() ?? false;

    if (!hasUnsavedChanges) {
      if (options.nextSection) {
        setActiveSection(options.nextSection);
        return;
      }

      if (options.logout) {
        void onLogout();
      }
      return;
    }

    setPendingSectionChange(options.nextSection ?? null);
    setPendingLogout(options.logout === true);
    setShowUnsavedSettingsModal(true);
  };

  const openSection = (section: AdminSection) => {
    if (!canOpenSection(perms, section)) return;
    if (activeSection === "settings") {
      attemptLeaveSettings({ nextSection: section });
      return;
    }

    setActiveSection(section);
  };

  const saveAndLeaveSettings = async () => {
    if (!settingsLeaveGuard) return;
    setLeavingAfterSave(true);
    const saved = await settingsLeaveGuard.saveChanges();
    setLeavingAfterSave(false);
    if (saved) {
      await finishPendingLeave();
    }
  };

  if (booting) {
    return <p className="section-subtitle">Caricamento dashboard...</p>;
  }

  const currentDay = todayKey();
  const activeReservations = reservations.filter((reservation) => {
    const status = reservation.status as ReservationStatus | undefined;
    return (
      typeof reservation.date === "string" &&
      reservation.date >= currentDay &&
      (status === "pending" || status === "proposed" || status === "confirmed")
    );
  });

  const pendingReservationsCount = activeReservations.filter(
    (reservation) => reservation.status === "pending",
  ).length;
  const proposedReservationsCount = activeReservations.filter(
    (reservation) => reservation.status === "proposed",
  ).length;
  const reservationsAttentionCount =
    pendingReservationsCount + proposedReservationsCount;

  const todayReservations = activeReservations.filter(
    (reservation) =>
      reservation.date === currentDay && reservation.status === "confirmed",
  );
  const todayGuestsCount = todayReservations.reduce((sum, reservation) => {
    return sum + (typeof reservation.guests === "number" ? reservation.guests : 0);
  }, 0);
  const firstReservationTime =
    todayReservations
      .map((reservation) =>
        typeof reservation.time === "string" ? reservation.time : "",
      )
      .filter(Boolean)
      .sort((left, right) => left.localeCompare(right))[0] ?? "--:--";

  const dashboardDate = formatDashboardDate();
  const totalCapacity = reservationSettings.capacityPerSlot;
  const occupancyRatio =
    totalCapacity > 0
      ? Math.min((todayGuestsCount / totalCapacity) * 100, 100)
      : 0;
  const firstName = userName.trim().split(/\s+/)[0] ?? "";
  const topbarTitle = sectionTitle(activeSection, firstName);

  return (
    <section className="admin-shell">
      <div className="admin-topbar">
        <h2>{topbarTitle}</h2>
        {activeSection === "home" ? (
          <div className="admin-topbar-side">
            <p>{dashboardDate}</p>
            <button
              type="button"
              className="admin-mini-btn"
              onClick={() => void onLogout()}
            >
              Esci
            </button>
          </div>
        ) : null}
      </div>

      {logoutError ? <p className="error-text">{logoutError}</p> : null}

      {activeSection === "home" ? (
        <div className="admin-home-grid">
          {canReservations ? (
          <article className="admin-home-card">
            <div className="admin-home-card-head">
              <span className="admin-home-card-icon" aria-hidden>
                <AdminNavIcon icon="reservations" />
              </span>
              <span className="admin-home-card-label">Prenotazioni</span>
            </div>
            <strong className="admin-home-card-metric">
              {todayReservations.length}
            </strong>
            <p className="admin-home-card-copy">
              {todayReservations.length > 0
                ? "Coperti confermati oggi"
                : "Nessuna prenotazione per oggi"}
            </p>
            <div className="admin-home-card-meta">
              {todayReservations.length > 0 ? (
                <>
                  <span>Coperti: {todayGuestsCount}</span>
              <div
                className="admin-home-progress"
                aria-hidden
              >
                <span
                  className="admin-home-progress-bar"
                  style={{ width: `${occupancyRatio}%` }}
                />
              </div>
              <span className="admin-home-meta-neutral">
                🕘 Prima: {firstReservationTime}
              </span>
                </>
              ) : null}
              {reservationsAttentionCount > 0 ? (
                <span className="admin-home-meta-warm">
                  ⚠️ Da gestire: {reservationsAttentionCount}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              className="admin-home-card-action"
              onClick={() => openSection("reservations")}
            >
              Vai alle prenotazioni
            </button>
          </article>
          ) : null}

          {canMenu ? (
          <article className="admin-home-card">
            <div className="admin-home-card-head">
              <span className="admin-home-card-icon" aria-hidden>
                <AdminNavIcon icon="menu" />
              </span>
              <span className="admin-home-card-label">Menu</span>
            </div>
            <strong className="admin-home-card-metric">
              {visibleMenuItemsCount}
            </strong>
            <p className="admin-home-card-copy">Piatti online</p>
            <div className="admin-home-card-meta">
              <span>{visibleMenuCategoriesCount} categorie</span>
              <span>{menuIngredientsCount} ingredienti</span>
            </div>
            <button
              type="button"
              className="admin-home-card-action"
              onClick={() => openSection("menu")}
            >
              Apri menu
            </button>
          </article>
          ) : null}

          {canReadSettings ? (
          <article className="admin-home-card">
            <div className="admin-home-card-head">
              <span className="admin-home-card-icon" aria-hidden>
                <AdminNavIcon icon="settings" />
              </span>
              <span className="admin-home-card-label">Servizio</span>
            </div>
            <strong className="admin-home-card-metric admin-home-card-metric-text">
              Oggi
            </strong>
            <p className="admin-home-card-copy">
              Assetto del servizio prenotazioni di oggi
            </p>
            <div className="admin-home-card-meta">
              <span>Capienza totale: {totalCapacity}</span>
              <span>
                Servizio: {reservationSettings.openTime} - {reservationSettings.closeTime}
              </span>
            </div>
            {perms.includes("settings") ? (
              <button
                type="button"
                className="admin-home-card-action"
                onClick={() => openSection("settings")}
              >
                Apri impostazioni
              </button>
            ) : null}
          </article>
          ) : null}
        </div>
      ) : null}

      {activeSection === "menu" ? <AdminMenuPanel /> : null}

      {activeSection === "users" ? <AdminUsersPanel /> : null}

      {activeSection === "reservations" ? (
        <AdminReservationsPanel highlightedCode={highlightedCode} />
      ) : null}

      {activeSection === "settings" ? (
        <AdminReservationsPanel
          settingsOnly
          onLogout={() => attemptLeaveSettings({ logout: true })}
          onSettingsLeaveGuardChange={setSettingsLeaveGuard}
        />
      ) : null}

      <div
        className="admin-bottom-nav"
        role="navigation"
        aria-label="Azioni dashboard"
      >
        <button
          type="button"
          className={
            activeSection === "home"
              ? "admin-bottom-btn active"
              : "admin-bottom-btn"
          }
          onClick={() => openSection("home")}
          aria-label="Homepage"
          title="Homepage"
        >
          <span className="admin-bottom-symbol" aria-hidden>
            <AdminNavIcon icon="home" />
          </span>
        </button>
        {canReservations ? (
        <button
          type="button"
          className={
            activeSection === "reservations"
              ? "admin-bottom-btn active"
              : "admin-bottom-btn"
          }
          onClick={() => openSection("reservations")}
          aria-label="Prenotazioni"
          title="Prenotazioni"
        >
          {reservationsAttentionCount > 0 ? (
            <span className="admin-bottom-badge">
              {reservationsAttentionCount}
            </span>
          ) : null}
          <span className="admin-bottom-symbol" aria-hidden>
            <AdminNavIcon icon="reservations" />
          </span>
        </button>
        ) : null}
        {canMenu ? (
        <button
          type="button"
          className={
            activeSection === "menu"
              ? "admin-bottom-btn active"
              : "admin-bottom-btn"
          }
          onClick={() => openSection("menu")}
          aria-label="Menu"
          title="Menu"
        >
          <span className="admin-bottom-symbol" aria-hidden>
            <AdminNavIcon icon="menu" />
          </span>
        </button>
        ) : null}
        {perms.includes("users") ? (
        <button
          type="button"
          className={
            activeSection === "users"
              ? "admin-bottom-btn active"
              : "admin-bottom-btn"
          }
          onClick={() => openSection("users")}
          aria-label="Utenti"
          title="Utenti"
        >
          <span className="admin-bottom-symbol" aria-hidden>
            <AdminNavIcon icon="users" />
          </span>
        </button>
        ) : null}
        {perms.includes("settings") ? (
        <button
          type="button"
          className={
            activeSection === "settings"
              ? "admin-bottom-btn active"
              : "admin-bottom-btn"
          }
          onClick={() => openSection("settings")}
          aria-label="Impostazioni"
          title="Impostazioni"
        >
          <span className="admin-bottom-symbol" aria-hidden>
            <AdminNavIcon icon="settings" />
          </span>
        </button>
        ) : null}
      </div>

      {showUnsavedSettingsModal ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal admin-leave-settings-modal">
            <div className="admin-modal-head">
              <h3>Modifiche non salvate</h3>
            </div>
            <p>
              Hai aggiornato le impostazioni delle prenotazioni ma non le hai
              ancora salvate.
            </p>
            <p>
              Puoi salvare prima di uscire oppure annullare le modifiche di
              questa sessione.
            </p>
            <div className="booking-step-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => void saveAndLeaveSettings()}
                disabled={leavingAfterSave}
              >
                {leavingAfterSave ? "Salvataggio..." : "Salva e continua"}
              </button>
            </div>
            <div className="booking-step-actions two-buttons">
              <button
                type="button"
                className="btn-secondary admin-modal-btn"
                disabled={leavingAfterSave}
                onClick={() => {
                  settingsLeaveGuard?.discardChanges();
                  void finishPendingLeave();
                }}
              >
                Annulla modifiche
              </button>
              <button
                type="button"
                className="btn-secondary admin-modal-btn"
                disabled={leavingAfterSave}
                onClick={() => {
                  setShowUnsavedSettingsModal(false);
                  setPendingSectionChange(null);
                  setPendingLogout(false);
                }}
              >
                Resta nella pagina
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
