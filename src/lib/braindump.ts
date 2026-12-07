import { addDays, dayOfWeek, weekStart } from "./dates";
import { isArea, type AreaId } from "./areas";

/** One sticky note on the braindump board. */
export interface Note {
  id: string;
  text: string;
  /** Free-text details you add by opening the card, e.g. which products still need photos. */
  details?: string;
  area: AreaId;
  /** "me" once someone picked the colour by hand, so the brain never overrides it. */
  areaBy: "brain" | "me";
  /** ISO day it's planned for; empty means it's still in the dump. */
  day?: string;
  done?: boolean;
  /** A weekly job: ticking it logs it as done and sends it back to the braindump for next time. */
  repeat?: boolean;
  /** Position within its column, small first. */
  order: number;
  createdAt: string;
  updatedAt: string;
  /** Kept as a marker so a delete on one device isn't undone by another. */
  deleted?: boolean;
}

export const NOTES_KEY = "braindump";
export const BRAIN_KEY = "braindump:brain";

export function newNote(text: string, area: AreaId, now = new Date().toISOString()): Note {
  return { id: `n-${crypto.randomUUID().slice(0, 10)}`, text: text.trim(), area, areaBy: "brain", order: Date.now(), createdAt: now, updatedAt: now };
}

export function cleanNotes(raw: unknown): Note[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((n): n is Note => !!n && typeof n.id === "string" && typeof n.text === "string").map((n) => ({ ...n, area: isArea(n.area) ? n.area : "other", details: typeof n.details === "string" && n.details.trim() ? n.details : undefined }));
}

/** Two people editing at once: keep the newest version of each note. */
export function mergeNotes(a: Note[], b: Note[]): Note[] {
  const byId = new Map<string, Note>();
  for (const n of [...a, ...b]) {
    const have = byId.get(n.id);
    if (!have || n.updatedAt > have.updatedAt) byId.set(n.id, n);
  }
  // Deleted markers older than 60 days can go.
  const cutoff = new Date(Date.now() - 60 * 864e5).toISOString();
  return [...byId.values()].filter((n) => !(n.deleted && n.updatedAt < cutoff));
}

export const WORKDAYS = 5;
export const weekDays = (monday: string) => Array.from({ length: WORKDAYS }, (_, i) => addDays(monday, i));

/**
 * Which column a note shows in for the week starting `monday`:
 * a weekday of this week, the dump, or nowhere (another week, done in the past, or deleted).
 * Unfinished notes planned for an earlier week come back to the dump, marked as carried over.
 */
export function columnOf(n: Note, monday: string, today: string): { col: "dump" | string; carried?: boolean } | null {
  if (n.deleted) return null;
  const days = weekDays(monday);
  if (!n.day) return { col: "dump" };
  if (days.includes(n.day)) return { col: n.day };
  if (n.day < monday && !n.done && monday <= today) return { col: "dump", carried: true };
  return null;
}

/** Puts a note at a position in a column, renumbering that column. Returns the changed notes. */
export function placeNote(all: Note[], id: string, col: "dump" | string, index: number, now = new Date().toISOString()): Note[] {
  const moving = all.find((n) => n.id === id);
  if (!moving) return [];
  const day = col === "dump" ? undefined : col;
  const inCol = all.filter((n) => n.id !== id && !n.deleted && (n.day ?? "dump") === (day ?? "dump")).sort((a, b) => a.order - b.order);
  inCol.splice(Math.max(0, Math.min(index, inCol.length)), 0, { ...moving, day });
  return inCol
    .map((n, i) => ({ n, order: (i + 1) * 10 }))
    .filter(({ n, order }) => n.id === id || n.order !== order)
    .map(({ n, order }) => ({ ...n, order, updatedAt: now }));
}

/** The work week to plan: this one, or next week once it's the weekend. */
export function planningMonday(today: string): string {
  return dayOfWeek(today) >= 6 ? addDays(weekStart(today), 7) : weekStart(today);
}
/** The day "today's plan" shows: today, or Monday on a weekend. */
export const planningDay = (today: string) => (dayOfWeek(today) >= 6 ? planningMonday(today) : today);

/** One ticked-off note, kept for the year's done list (settings `braindump:done:<year>`). */
export interface DoneEntry {
  id: string;
  noteId: string;
  text: string;
  area: Note["area"];
  /** The day it counts for: the day it was planned for, or the day it was ticked. */
  day: string;
  doneAt: string;
  by?: string;
  repeat?: boolean;
  /** Unticked again: kept as a marker so the merge doesn't bring it back. */
  undone?: boolean;
}

export const doneKey = (year: string | number) => `braindump:done:${year}`;

export function doneEntry(n: Note, today: string, by: string | null, now = new Date().toISOString()): DoneEntry {
  const day = n.day && n.day <= today ? n.day : today;
  return { id: `d-${crypto.randomUUID().slice(0, 10)}`, noteId: n.id, text: n.text, area: n.area, day, doneAt: now, by: by ?? undefined, repeat: n.repeat || undefined };
}

export function mergeDone(a: DoneEntry[], b: DoneEntry[]): DoneEntry[] {
  const byId = new Map<string, DoneEntry>();
  for (const e of [...a, ...b]) {
    const have = byId.get(e.id);
    if (!have || (e.undone && !have.undone)) byId.set(e.id, e);
  }
  return [...byId.values()].sort((x, y) => x.day.localeCompare(y.day) || x.doneAt.localeCompare(y.doneAt));
}

/** Ticking a repeating note: log it and send it back to the dump, at the bottom. */
export function recycle(n: Note, now = new Date().toISOString()): Note {
  return { ...n, day: undefined, done: false, order: Date.now(), updatedAt: now };
}

/** Groups the year's done list by work week (Monday), newest week first. */
export function doneByWeek(entries: DoneEntry[]): { monday: string; items: DoneEntry[] }[] {
  const weeks = new Map<string, DoneEntry[]>();
  for (const e of entries) {
    if (e.undone) continue;
    const m = weekStart(e.day);
    weeks.set(m, [...(weeks.get(m) ?? []), e]);
  }
  return [...weeks.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([monday, items]) => ({ monday, items }));
}

export function doneCsv(entries: DoneEntry[]): string {
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = entries.filter((e) => !e.undone).map((e) => [e.day, weekStart(e.day), q(e.text), q(e.area), e.repeat ? "weekly" : "", q(e.by ?? "")].join(","));
  return ["date,week_of,task,department,repeats,done_by", ...rows].join("\n");
}
