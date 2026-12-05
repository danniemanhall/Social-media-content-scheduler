import { addDays } from "./dates";
import type { AreaId } from "./areas";

/** The business "departments" in the left menu. Colours come from areas.ts (--area-* in styles.css). */
export type Dept = "home" | "social" | "planner" | "sales" | "clients";
export type SocialTab = "overview" | "year" | "calendar" | "brief" | "media" | "brand";

/** Each department wears one brand colour (CSS variable) on its menu badge and home cards. */
export const DEPTS: { id: Dept; label: string; icon: string; tone: string; soon?: string }[] = [
  { id: "home", label: "Dashboard", icon: "◫", tone: "mix" },
  { id: "social", label: "Social media", icon: "◎", tone: "area-social" },
  { id: "planner", label: "Braindump", icon: "✎", tone: "mix" },
  { id: "sales", label: "Sales", icon: "↗", tone: "area-sales", soon: "Your monthly target (R50k cash-flow goal) and progress, by channel: Takealot, Amazon, website, outlets and payments." },
  { id: "clients", label: "Clients & invoices", icon: "☰", tone: "area-clients", soon: "Resellers, wholesale and consignment clients, their orders, consignment sold-through, invoices, product reports and follow-up reminders." },
];

export const SOCIAL_TABS: { id: SocialTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "year", label: "Year ahead" },
  { id: "calendar", label: "Calendar" },
  { id: "brief", label: "Creator brief" },
  { id: "media", label: "Media" },
  { id: "brand", label: "Brand & ideas" },
];

export interface Route {
  dept: Dept;
  tab: SocialTab;
}

/** Reads the address hash. Old links like #calendar still open the social media page they pointed to. */
export function parseRoute(hash: string): Route {
  const [a, b] = hash.replace(/^#\/?/, "").split("/");
  const isTab = (x?: string): x is SocialTab => SOCIAL_TABS.some((t) => t.id === x);
  if (isTab(a)) return { dept: "social", tab: a };
  if (DEPTS.some((d) => d.id === a)) return { dept: a as Dept, tab: isTab(b) ? b : "overview" };
  return { dept: "home", tab: "overview" };
}

export function routeHash(r: Route): string {
  if (r.dept === "social") return `#social/${r.tab}`;
  return `#${r.dept}`;
}

/** Snapshot cards the home page can show. Each person picks theirs. */
export type CardId = "social-stats" | "social-week" | "coming-up" | "rhythm" | "plan" | "sales-target" | "follow-ups";
export const CARDS: { id: CardId; label: string; tone: string; soon?: boolean }[] = [
  { id: "social-stats", label: "Social media at a glance", tone: "area-social" },
  { id: "social-week", label: "This week's posts", tone: "area-social" },
  { id: "coming-up", label: "Campaigns and sales coming up", tone: "area-social" },
  { id: "plan", label: "Today's plan from the braindump", tone: "mix" },
  { id: "rhythm", label: "This week's rhythm", tone: "mix" },
  { id: "sales-target", label: "Sales target", tone: "area-sales", soon: true },
  { id: "follow-ups", label: "Client follow-ups", tone: "area-clients", soon: true },
];
export const DEFAULT_CARDS: CardId[] = ["plan", "social-stats", "rhythm", "social-week", "coming-up"];

/** What's saved per person: their cards in order, and every card that existed then (so new cards can be shown once). */
export interface SavedCards {
  cards: CardId[];
  known: CardId[];
}
const PHASE1_CARDS: CardId[] = ["social-stats", "social-week", "coming-up", "rhythm"];

/** Keeps only known, ready cards in the saved order, without repeats, and adds cards that are new since it was saved. */
export function cleanCards(saved: unknown): CardId[] {
  if (saved == null) return DEFAULT_CARDS;
  const list = Array.isArray(saved) ? saved : (saved as SavedCards).cards;
  const known = Array.isArray(saved) ? PHASE1_CARDS : (saved as SavedCards).known ?? [];
  if (!Array.isArray(list)) return DEFAULT_CARDS;
  const ready = CARDS.filter((c) => !c.soon).map((c) => c.id);
  const kept = [...new Set(list)].filter((x): x is CardId => ready.includes(x as CardId));
  const fresh = DEFAULT_CARDS.filter((c) => !known.includes(c) && !kept.includes(c));
  return [...fresh, ...kept];
}

export function toSaved(cards: CardId[]): SavedCards {
  return { cards, known: CARDS.filter((c) => !c.soon).map((c) => c.id) };
}

export function dashboardKey(email: string | null): string {
  return `dashboard:${(email ?? "me").toLowerCase().replace(/[^\w.:-]/g, "_")}`.slice(0, 100);
}

/** Daniel's anchored rhythms (from his list, Dec 2026). Phase 2 makes these editable. */
export interface RhythmItem {
  date: string;
  title: string;
  note?: string;
  area: AreaId;
}

export function rhythmForWeek(weekStartISO: string): RhythmItem[] {
  const out: RhythmItem[] = [
    { date: weekStartISO, title: "Foundation meeting", note: "Every 2nd Monday morning", area: "clients" },
    { date: addDays(weekStartISO, 2), title: "Sales reports", area: "sales" },
  ];
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStartISO, i);
    if (d.slice(8) === "25") out.push({ date: d, title: "Make payments", note: "Around the 25th", area: "admin" });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
