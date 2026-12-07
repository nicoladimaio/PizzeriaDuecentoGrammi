"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AdminNavIcon, AdminUiIcon } from "@/components/admin-nav-icon";
import type { AdminNavItem, AdminSection } from "@/lib/admin-nav";

type AdminMobileNavProps = {
  items: AdminNavItem[];
  active: AdminSection;
  attentionCount: number;
  onOpen: (section: AdminSection) => void;
  onGoToSite: () => void;
  onLogout: () => void;
  title: string;
  name: string;
  summary: string;
  profile: ReactNode;
};

/**
 * Telefono (sotto 768px): barra in alto con il titolo della sezione; il tasto
 * a sinistra apre da sinistra il menu con nomi, conteggi, Vai al sito ed Esci.
 */
export function AdminMobileNav({
  items,
  active,
  attentionCount,
  onOpen,
  onGoToSite,
  onLogout,
  title,
  name,
  summary,
  profile,
}: AdminMobileNavProps) {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (!open) {
      // Il fuoco torna al tasto che ha aperto il menu.
      if (wasOpen.current) toggleRef.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("button")?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      // Il fuoco resta dentro il menu finché è aperto.
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>("button");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <div className="admin-mobile-nav">
      <header className="admin-mobile-top">
        <button
          ref={toggleRef}
          type="button"
          className="admin-icon-btn"
          aria-label="Apri il menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <AdminUiIcon name="burger" />
          {attentionCount > 0 ? <span className="admin-rail-badge">{attentionCount}</span> : null}
        </button>
        <span className="admin-mobile-title">{title}</span>
        {profile}
      </header>

      {open ? (
        <div className="admin-drawer">
          <div className="admin-drawer-scrim" onClick={() => setOpen(false)} />
          <nav
            ref={panelRef}
            className="admin-drawer-panel"
            aria-label="Sezioni"
            role="dialog"
            aria-modal="true"
          >
            <div className="admin-drawer-head">
              <span className="admin-mark" aria-hidden>
                200
              </span>
              <span>
                <strong>Duecento Grammi</strong>
                <small>Area riservata</small>
              </span>
              <button
                type="button"
                className="admin-icon-btn"
                aria-label="Chiudi il menu"
                onClick={() => setOpen(false)}
              >
                <AdminUiIcon name="close" />
              </button>
            </div>
            {items.map((item) => (
              <button
                key={item.section}
                type="button"
                className="admin-drawer-item"
                aria-current={item.section === active ? "page" : undefined}
                onClick={() => choose(() => onOpen(item.section))}
              >
                <AdminNavIcon icon={item.section} />
                {item.label}
                {item.section === "reservations" && attentionCount > 0 ? (
                  <span className="admin-drawer-count">{attentionCount}</span>
                ) : null}
              </button>
            ))}
            <span className="admin-sidebar-spacer" />
            <button
              type="button"
              className="admin-drawer-item"
              onClick={() => choose(onGoToSite)}
            >
              <AdminUiIcon name="site" />
              Vai al sito
            </button>
            <div className="admin-drawer-me">
              <span>
                <strong>{name}</strong>
                <small>{summary}</small>
              </span>
              <button
                type="button"
                className="admin-icon-btn admin-drawer-logout"
                aria-label="Esci"
                onClick={() => choose(onLogout)}
              >
                <AdminUiIcon name="logout" />
              </button>
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
