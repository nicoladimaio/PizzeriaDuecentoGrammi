"use client";

import type { ReactNode } from "react";
import { AdminNavIcon, AdminUiIcon } from "@/components/admin-nav-icon";
import type { AdminNavItem, AdminSection } from "@/lib/admin-nav";

type AdminSidebarProps = {
  items: AdminNavItem[];
  active: AdminSection;
  attentionCount: number;
  onOpen: (section: AdminSection) => void;
  onGoToSite: () => void;
  profile: ReactNode;
};

/**
 * Barra laterale sottile del pannello (da 768px in su), come quella di Libra:
 * sole icone, il nome compare accanto al passaggio del mouse o col fuoco da
 * tastiera; la sezione in cui si è ha il foglietto bianco e il filo verde.
 */
export function AdminSidebar({
  items,
  active,
  attentionCount,
  onOpen,
  onGoToSite,
  profile,
}: AdminSidebarProps) {
  return (
    <nav className="admin-sidebar" aria-label="Sezioni">
      <span className="admin-mark" aria-hidden>
        200
      </span>
      {items.map((item) => (
        <button
          key={item.section}
          type="button"
          className="admin-rail-btn"
          aria-label={
            item.section === "reservations" && attentionCount > 0
              ? `${item.label}, ${attentionCount} da gestire`
              : item.label
          }
          aria-current={item.section === active ? "page" : undefined}
          onClick={() => onOpen(item.section)}
        >
          <AdminNavIcon icon={item.section} />
          {item.section === "reservations" && attentionCount > 0 ? (
            <span className="admin-rail-badge">{attentionCount}</span>
          ) : null}
          <span className="admin-rail-label" aria-hidden>
            {item.label}
          </span>
        </button>
      ))}
      <span className="admin-sidebar-spacer" />
      <button
        type="button"
        className="admin-rail-btn"
        aria-label="Vai al sito"
        onClick={onGoToSite}
      >
        <AdminUiIcon name="site" />
        <span className="admin-rail-label" aria-hidden>
          Vai al sito
        </span>
      </button>
      {profile}
    </nav>
  );
}
