"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AdminChangePassword } from "@/components/admin-change-password";
import { AdminUiIcon } from "@/components/admin-nav-icon";

type AdminProfileMenuProps = {
  name: string;
  email: string;
  summary: string;
  onLogout: () => void;
  error: string | null;
  /** sidebar: il riquadro si apre a destra della barra; topbar: sotto, allineato a destra. */
  placement: "sidebar" | "topbar";
  /** Voci in più in cima (sul telefono: Utenti, Vai al sito). */
  extraItems?: { label: string; icon: ReactNode; onSelect: () => void }[];
};

/** Cerchio con l'iniziale: apre chi sei, i tuoi permessi ed Esci. */
export function AdminProfileMenu({
  name,
  email,
  summary,
  onLogout,
  error,
  placement,
  extraItems = [],
}: AdminProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const initial = (name.trim() || email.trim()).charAt(0).toUpperCase() || "?";

  // Un errore d'uscita va mostrato anche se il riquadro era chiuso.
  const visible = open || Boolean(error);

  useEffect(() => {
    if (!visible) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [visible]);

  return (
    <div className={`admin-profile admin-profile-${placement}`} ref={rootRef}>
      <button
        type="button"
        className="admin-avatar"
        aria-label={`Profilo di ${name || email}`}
        aria-expanded={visible}
        onClick={() => setOpen((current) => !current)}
      >
        {initial}
      </button>
      {visible ? (
        <div className="admin-profile-pop" role="dialog" aria-label="Profilo">
          <strong>{name || email}</strong>
          {name ? <span>{email}</span> : null}
          <span>{summary}</span>
          {error ? <p className="error-text">{error}</p> : null}
          {extraItems.map((item) => (
            <button
              key={item.label}
              type="button"
              className="admin-profile-logout admin-profile-password"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className="admin-profile-logout admin-profile-password"
            onClick={() => {
              setOpen(false);
              setChangingPassword(true);
            }}
          >
            <AdminUiIcon name="lock" />
            Cambia password
          </button>
          <button
            type="button"
            className="admin-profile-logout"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
          >
            <AdminUiIcon name="logout" />
            Esci
          </button>
        </div>
      ) : null}
      {changingPassword
        ? createPortal(
            <AdminChangePassword onClose={() => setChangingPassword(false)} />,
            document.body,
          )
        : null}
    </div>
  );
}
