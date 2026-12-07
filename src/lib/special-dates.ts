import { addDaysToDateKey, getWeekdayOfDateKey } from "./rome-time.ts";

// Logica di Impostazioni › Date speciali e Fasce orarie: funzioni pure,
// provate in tests/special-dates.test.ts.

type DaySettings = {
  workingDays: number[];
  holidays: string[];
  specialOpenings: string[];
};

/** open: aperto come sempre · rest: giorno di riposo · closed: chiuso apposta · extra: aperto in via straordinaria. */
export type DayKind = "open" | "rest" | "closed" | "extra";

export type DayAction = "close" | "reopen" | "open-extra" | "remove-extra";

export type SpecialPeriod = {
  kind: "closed" | "extra";
  start: string;
  end: string;
  days: number;
};

/** Celle del mese "YYYY-MM", settimana da lunedì; null = casella vuota. */
export function monthGrid(month: string): (string | null)[] {
  const first = `${month}-01`;
  const offset = (getWeekdayOfDateKey(first) + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: offset }, () => null);
  for (let day = first; day.startsWith(month); day = addDaysToDateKey(day, 1)) {
    cells.push(day);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function dayKind(date: string, settings: DaySettings): DayKind {
  if (settings.holidays.includes(date)) return "closed";
  if (settings.specialOpenings.includes(date)) return "extra";
  return settings.workingDays.includes(getWeekdayOfDateKey(date)) ? "open" : "rest";
}

/** Tutti i giorni tra due date, estremi compresi, in ordine. */
export function datesInRange(a: string, b: string): string[] {
  const [start, end] = a <= b ? [a, b] : [b, a];
  const days: string[] = [];
  for (let day = start; day <= end; day = addDaysToDateKey(day, 1)) days.push(day);
  return days;
}

const sortedUnique = (values: string[]) => [...new Set(values)].sort();

export function applyDayAction<T extends DaySettings>(
  settings: T,
  dates: string[],
  action: DayAction,
): T {
  const set = new Set(dates);
  switch (action) {
    case "close":
      return {
        ...settings,
        holidays: sortedUnique([...settings.holidays, ...dates]),
        specialOpenings: settings.specialOpenings.filter((day) => !set.has(day)),
      };
    case "reopen":
      return { ...settings, holidays: settings.holidays.filter((day) => !set.has(day)) };
    case "open-extra":
      return {
        ...settings,
        specialOpenings: sortedUnique([...settings.specialOpenings, ...dates]),
        holidays: settings.holidays.filter((day) => !set.has(day)),
      };
    case "remove-extra":
      return {
        ...settings,
        specialOpenings: settings.specialOpenings.filter((day) => !set.has(day)),
      };
  }
}

function groupConsecutive(dates: string[], kind: SpecialPeriod["kind"]): SpecialPeriod[] {
  const periods: SpecialPeriod[] = [];
  for (const day of sortedUnique(dates)) {
    const last = periods.at(-1);
    if (last && addDaysToDateKey(last.end, 1) === day) {
      last.end = day;
      last.days += 1;
    } else {
      periods.push({ kind, start: day, end: day, days: 1 });
    }
  }
  return periods;
}

/** Chiusure (raggruppate in periodi) e aperture straordinarie da oggi in poi. */
export function upcomingSpecials(settings: DaySettings, today: string): SpecialPeriod[] {
  const future = (values: string[]) => values.filter((day) => day >= today);
  return [
    ...groupConsecutive(future(settings.holidays), "closed"),
    ...groupConsecutive(future(settings.specialOpenings), "extra"),
  ].sort((a, b) => a.start.localeCompare(b.start));
}

/** Apre (open = true) o chiude un orario in tutti i giorni indicati. */
export function setSlotForAllDays(
  weeklyDisabledSlots: Record<string, string[]>,
  time: string,
  open: boolean,
  weekdays: number[],
): Record<string, string[]> {
  const next = { ...weeklyDisabledSlots };
  for (const weekday of weekdays) {
    const key = String(weekday);
    const current = next[key] ?? [];
    next[key] = open
      ? current.filter((value) => value !== time)
      : sortedUnique([...current, time]);
  }
  return next;
}
