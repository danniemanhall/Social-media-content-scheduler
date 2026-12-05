/**
 * The business's departments ("areas") and the one colour each wears everywhere in the app:
 * the left menu, dashboard cards, braindump notes and anything added later.
 * Change a colour here and in styles.css (--area-*) and it changes across the board.
 */
export type AreaId = "social" | "sales" | "clients" | "stock" | "online" | "admin" | "other";

export const AREAS: { id: AreaId; label: string; short: string; hint: string }[] = [
  { id: "social", label: "Social media & marketing", short: "Social", hint: "Posts, shoots, collabs, influencers" },
  { id: "sales", label: "Sales & outlets", short: "Sales", hint: "Targets, reports, new outlets, markets" },
  { id: "clients", label: "Clients & invoices", short: "Clients", hint: "Check-ins, orders, consignment, invoices" },
  { id: "stock", label: "Production & stock", short: "Stock", hint: "Tagging, dyeing, restocking, ordering rope" },
  { id: "online", label: "Online stores", short: "Online", hint: "Amazon, Takealot, website" },
  { id: "admin", label: "Admin & money", short: "Admin", hint: "Payments, bank, meetings, the app" },
  { id: "other", label: "Not sure yet", short: "Other", hint: "The brain couldn't tell" },
];

export const areaLabel = (id: AreaId) => AREAS.find((a) => a.id === id)?.label ?? id;
export const isArea = (x: unknown): x is AreaId => AREAS.some((a) => a.id === x);

/** Words that point to an area. Specific names weigh 3, everyday words 1. */
const RULES: Record<Exclude<AreaId, "other">, [string, number][]> = {
  social: [
    ["instagram", 3], ["insta", 3], ["ig", 2], ["facebook", 3], ["tiktok", 3], ["pinterest", 3], ["reel", 3], ["reels", 3],
    ["story", 2], ["stories", 2], ["post", 2], ["posts", 2], ["caption", 3], ["hashtag", 3], ["content", 2], ["canva", 2],
    ["shoot", 2], ["photoshoot", 3], ["collab", 3], ["collabs", 3], ["influencer", 3], ["influencers", 3], ["sponsor", 3],
    ["sponsors", 3], ["gifting", 2], ["marketing", 2], ["social", 2], ["newsletter", 2], ["creator", 2], ["brief", 1], ["video", 1],
  ],
  sales: [
    ["sales", 3], ["sale", 2], ["target", 2], ["revenue", 3], ["cash flow", 3], ["cashflow", 3], ["r50k", 3], ["outlet", 2],
    ["outlets", 2], ["new outlet", 3], ["pitch", 2], ["market", 2], ["markets", 2], ["sales report", 4], ["report", 1], ["leads", 2],
  ],
  clients: [
    ["client", 3], ["clients", 3], ["invoice", 3], ["invoices", 3], ["follow up", 3], ["follow-up", 3], ["followup", 3],
    ["check in", 2], ["check-in", 2], ["consignment", 3], ["wholesale", 3], ["reseller", 3], ["resellers", 3], ["stockist", 3],
    ["stockists", 3], ["plett", 3], ["sedge", 3], ["sedgefield", 3], ["foundation", 2], ["visit", 1], ["shop", 1], ["quote", 2],
  ],
  stock: [
    ["tag", 2], ["tagging", 3], ["tags", 2], ["dye", 3], ["dyeing", 3], ["dyed", 2], ["rope", 2], ["stock", 2], ["inventory", 3],
    ["restock", 2], ["restocking", 2], ["sew", 3], ["sewing", 3], ["production", 3], ["make", 1], ["milla", 3], ["supplier", 3],
    ["suppliers", 3], ["materials", 2], ["prices", 1], ["pricing", 1], ["packaging", 1], ["labels", 2], ["thread", 2],
  ],
  online: [
    ["amazon", 4], ["takealot", 4], ["website", 3], ["site", 2], ["listing", 3], ["listings", 3], ["shopify", 3], ["woocommerce", 3],
    ["shipping", 2], ["ship", 2], ["voucher", 2], ["vouchers", 2], ["deal", 1], ["deals", 1], ["export", 2], ["seo", 3], ["checkout", 3],
  ],
  admin: [
    ["pay", 2], ["payment", 3], ["payments", 3], ["bank", 3], ["vat", 3], ["sars", 4], ["tax", 3], ["accountant", 3], ["bills", 3],
    ["bill", 2], ["insurance", 3], ["admin", 3], ["meeting", 2], ["email", 1], ["emails", 1], ["app", 2], ["dashboard", 2], ["budget", 2],
    ["salary", 3], ["salaries", 3], ["debit order", 3],
  ],
};

/** What the brain has learnt from your own changes: word -> area -> times. */
export type Brain = Record<string, Partial<Record<AreaId, number>>>;

const STOP = new Set(["the", "a", "an", "and", "or", "to", "for", "of", "on", "in", "at", "with", "my", "our", "do", "get", "it", "is", "be", "up", "new", "about", "from", "this", "that", "need", "send"]);

export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

/** Guesses a note's area from its words and from what you've taught it. */
export function guessArea(text: string, brain: Brain = {}): { area: AreaId; sure: boolean } {
  const lower = ` ${text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ")} `;
  const toks = words(text);
  const score: Partial<Record<AreaId, number>> = {};
  for (const [area, list] of Object.entries(RULES) as [AreaId, [string, number][]][]) {
    for (const [kw, w] of list) if (lower.includes(` ${kw} `)) score[area] = (score[area] ?? 0) + w;
  }
  // Your corrections count double: they're how the brain learns your words (client names, product names…).
  for (const t of toks) for (const [area, n] of Object.entries(brain[t] ?? {}) as [AreaId, number][]) score[area] = (score[area] ?? 0) + 2 * n;
  const ranked = (Object.entries(score) as [AreaId, number][]).sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[0][1] <= 0) return { area: "other", sure: false };
  const [top, second] = ranked;
  return { area: top[0], sure: !second || top[1] >= second[1] * 1.5 };
}

/** Teaches the brain: these words belong to this area. */
export function learn(brain: Brain, text: string, area: AreaId): Brain {
  if (area === "other") return brain;
  const next: Brain = { ...brain };
  for (const t of new Set(words(text))) next[t] = { ...next[t], [area]: (next[t]?.[area] ?? 0) + 1 };
  return next;
}
