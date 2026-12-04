import { addDays } from "./dates";

/** The business "departments" in the left menu. Only social media is built so far. */
export type Dept = "home" | "social" | "planner" | "sales" | "clients";
export type SocialTab = "overview" | "year" | "calendar" | "brief" | "media" | "brand";

/** Each department wears one brand colour (CSS variable) on its menu badge and home cards. */
export const DEPTS: { id: Dept; label: string; icon: string; tone: string; soon?: string }[] = [
  { id: "home", label: "Dashboard", icon: "◫", tone: "espresso" },
  { id: "social", label: "Social media", icon: "◎", tone: "caramel" },
  { id: "planner", label: "Braindump & planner", icon: "✎", tone: "olive", soon: "To-dos, priorities and a calendar for what to do when, with optional Google Calendar sync. What you plan here will also feed the post ideas." },
  { id: "sales", label: "Sales", icon: "↗", tone: "sand", soon: "Your monthly target (R50k cash-flow goal) and progress, by channel: Takealot, Amazon, website, outlets and payments." },
  { id: "clients", label: "Clients & invoices", icon: "☰", tone: "beige", soon: "Resellers, wholesale and consignment clients, their orders, consignment sold-through, invoices, product reports and follow-up reminders." },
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
export type CardId = "social-stats" | "social-week" | "coming-up" | "rhythm" | "sales-target" | "follow-ups";
export const CARDS: { id: CardId; label: string; tone: string; soon?: boolean }[] = [
  { id: "social-stats", label: "Social media at a glance", tone: "caramel" },
  { id: "social-week", label: "This week's posts", tone: "caramel" },
  { id: "coming-up", label: "Campaigns and sales coming up", tone: "beige" },
  { id: "rhythm", label: "This week's rhythm", tone: "olive" },
  { id: "sales-target", label: "Sales target", tone: "sand", soon: true },
  { id: "follow-ups", label: "Client follow-ups", tone: "beige", soon: true },
];
export const DEFAULT_CARDS: CardId[] = ["social-stats", "rhythm", "social-week", "coming-up"];

/** Keeps only known, ready cards in the saved order, without repeats. */
export function cleanCards(saved: unknown): CardId[] {
  if (!Array.isArray(saved)) return DEFAULT_CARDS;
  const ready = new Set(CARDS.filter((c) => !c.soon).map((c) => c.id));
  return [...new Set(saved)].filter((x): x is CardId => ready.has(x as CardId));
}

export function dashboardKey(email: string | null): string {
  return `dashboard:${(email ?? "me").toLowerCase().replace(/[^\w.:-]/g, "_")}`.slice(0, 100);
}

/** Daniel's anchored rhythms (from his list, Dec 2026). Phase 2 makes these editable. */
export interface RhythmItem {
  date: string;
  title: string;
  note?: string;
}

export function rhythmForWeek(weekStartISO: string): RhythmItem[] {
  const out: RhythmItem[] = [
    { date: weekStartISO, title: "Foundation meeting", note: "Every 2nd Monday morning" },
    { date: addDays(weekStartISO, 2), title: "Sales reports" },
  ];
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStartISO, i);
    if (d.slice(8) === "25") out.push({ date: d, title: "Make payments", note: "Around the 25th" });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
