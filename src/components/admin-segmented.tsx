"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

export type AdminSegmentedOption<T extends string> = {
  value: T;
  label: ReactNode;
  /** Numero rosso accanto all'etichetta (0 o assente: niente). */
  count?: number;
  ariaLabel?: string;
};

type AdminSegmentedProps<T extends string> = {
  label: string;
  value: T;
  options: AdminSegmentedOption<T>[];
  onChange: (value: T) => void;
  className?: string;
};

/**
 * Interruttore a segmenti, come quello dell'iPhone: fondo grigio e scelta
 * bianca. Si usa al posto delle schede-pulsante; le frecce ← → cambiano scelta.
 */
export function AdminSegmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: AdminSegmentedProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = options.findIndex((option) => option.value === value);
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = options[(index + step + options.length) % options.length];
    if (!next) return;
    onChange(next.value);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button");
    buttons?.[options.indexOf(next)]?.focus();
  };

  return (
    <div
      ref={listRef}
      className={className ? `admin-segmented ${className}` : "admin-segmented"}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-label={option.ariaLabel}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
          >
            {option.label}
            {option.count ? (
              <span className="admin-segmented-count">{option.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
