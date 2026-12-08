"use client";

import type { ReactNode } from "react";
import { AdminNavIcon } from "@/components/admin-nav-icon";
import type { AdminNavItem, AdminSection } from "@/lib/admin-nav";

type AdminMobileNavProps = {
  /** Sezioni della barra in basso (vuoto: niente barra). */
  tabs: AdminNavItem[];
  active: AdminSection;
  attentionCount: number;
  onOpen: (section: AdminSection) => void;
  title: string;
  profile: ReactNode;
};

/**
 * Telefono (sotto 768px): in alto la spiga, il titolo della sezione e il
 * cerchio con l'iniziale; in basso le sezioni, sempre in vista, come nelle app
 * del telefono. Utenti, Vai al sito ed Esci stanno nel cerchio con l'iniziale.
 */
export function AdminMobileNav({
  tabs,
  active,
  attentionCount,
  onOpen,
  title,
  profile,
}: AdminMobileNavProps) {
  return (
    <div className="admin-mobile-nav">
      <header className="admin-mobile-top">
        <span className="admin-mark" aria-hidden />
        <span className="admin-mobile-title">{title}</span>
        {profile}
      </header>

      {tabs.length > 0 ? (
        <nav className="admin-tabbar" aria-label="Sezioni">
          {tabs.map((item) => (
            <button
              key={item.section}
              type="button"
              className="admin-tabbar-item"
              aria-current={item.section === active ? "page" : undefined}
              onClick={() => onOpen(item.section)}
            >
              <span className="admin-tabbar-icon">
                <AdminNavIcon icon={item.section} />
                {item.section === "reservations" && attentionCount > 0 ? (
                  <span className="admin-rail-badge">{attentionCount}</span>
                ) : null}
              </span>
              {item.label}
            </button>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
