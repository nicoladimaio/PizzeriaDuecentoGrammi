"use client";

import { useEffect, type ReactNode } from "react";

export type AdminSheetAction = {
  label: string;
  onSelect: () => void;
  tone?: "primary" | "danger" | "plain";
};

/**
 * Pannello di scelta: dal basso sul telefono, al centro sul computer.
 * Pochi pulsanti grandi e Annulla; toccando fuori o con Esc si chiude.
 * Ogni azione chiude il pannello.
 */
export function AdminSheet({
  title,
  text,
  children,
  actions,
  onClose,
}: {
  title: string;
  text?: ReactNode;
  children?: ReactNode;
  actions: AdminSheetAction[];
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="admin-sheet-backdrop" role="presentation" onClick={onClose}>
      <div
        className="admin-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <h3>{title}</h3>
        {text ? <p className="admin-sheet-text">{text}</p> : null}
        {children}
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            className={`admin-sheet-btn is-${action.tone ?? "plain"}`}
            onClick={() => {
              action.onSelect();
              onClose();
            }}
          >
            {action.label}
          </button>
        ))}
        <button type="button" className="admin-sheet-btn is-quiet" onClick={onClose}>
          Annulla
        </button>
      </div>
    </div>
  );
}
