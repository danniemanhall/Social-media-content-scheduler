import { BRAND } from "./brand";
import { addDays, monthOf, weekStart } from "./dates";
import type { Format, Idea, Pillar, Slot } from "./types";

/**
 * Suggestions for the guided post flow: ideas for an open slot, then
 * captions, calls to action, hashtags and music for the idea chosen.
 * Everything is worked out in the browser from the idea bank (the built-in
 * ideas plus Claude's monthly ones), so it's instant and free.
 */

export const formatsFor = (format: Format): Format[] => (format === "post" || format === "carousel" ? ["post", "carousel"] : [format]);

/** Small deterministic PRNG so the same slot lists ideas in the same order. */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => w.replace(/(ies)$/, "y").replace(/(?<!s)s$/, ""));
const STOP = new Set(["the", "and", "for", "with", "our", "your", "you", "are", "that", "this", "from", "into", "one", "how", "what", "some", "about", "post", "story", "reel", "idea", "ideas", "want"]);

export interface RankedIdea {
  idea: Idea;
  /** Short reasons it's suggested, e.g. "In season", "Not used lately". */
  why: string[];
  /** Matches the words typed in "Suggest ideas about…". */
  matched: boolean;
}

/**
 * Ideas for a slot, best first. Balances the week (pillars the week hasn't
 * had yet come first), keeps seasonal ideas to their months, rests ideas used
 * in the last 8 weeks, avoids the same product twice in a row, and puts ideas
 * matching `query` on top.
 */
export function rankIdeas(slot: Pick<Slot, "id" | "date" | "format">, bank: Idea[], history: Slot[], query = ""): RankedIdea[] {
  const month = monthOf(slot.date);
  const formats = formatsFor(slot.format);
  const ws = weekStart(slot.date);
  const others = history.filter((s) => s.id !== slot.id && s.ideaId);
  const recent = new Set(others.filter((s) => s.date >= addDays(slot.date, -56) && s.date <= addDays(slot.date, 56)).map((s) => s.ideaId));
  const week = others.filter((s) => weekStart(s.date) === ws);
  const weekPillars = new Set(week.map((s) => s.pillar));
  const before = others.filter((s) => s.date < slot.date && s.product).sort((a, b) => a.date.localeCompare(b.date));
  const lastProduct = before.at(-1)?.product;
  const want = words(query);
  const rand = rng(slot.id);

  const out: (RankedIdea & { score: number })[] = [];
  for (const idea of bank) {
    if (!formats.includes(idea.format)) continue;
    const seasonal = !!idea.months?.length;
    if (seasonal && !idea.months!.includes(month)) continue;
    const why: string[] = [];
    let score = rand();
    if (seasonal) {
      score += 1.5;
      why.push("In season");
    }
    if (recent.has(idea.id)) score -= 10;
    else why.push("Not used lately");
    if (!weekPillars.has(idea.pillar)) {
      score += 1;
      if (week.length) why.push(`Adds ${idea.pillar.toLowerCase()} to the week`);
    }
    if (idea.product && idea.product === lastProduct) score -= 2;
    let matched = false;
    if (want.length) {
      const text = new Set(words(`${idea.title} ${idea.prompt} ${idea.shots.join(" ")} ${idea.pillar} ${idea.product ?? ""} ${idea.caption}`));
      const hits = want.filter((w) => text.has(w)).length;
      if (hits) {
        matched = true;
        score += 20 + hits * 5;
      }
    }
    if (idea.id.startsWith("claude-")) why.push("New from Claude");
    out.push({ idea, why, matched, score });
  }
  return out.sort((a, b) => b.score - a.score).map(({ score: _s, ...r }) => r);
}

/** Copies an idea into a slot, keeping the slot's date, time, media and progress. */
export function applyIdea(slot: Slot, idea: Idea): Slot {
  return {
    ...slot,
    ideaId: idea.id,
    format: slot.format === "post" || slot.format === "carousel" ? idea.format : slot.format,
    pillar: idea.pillar,
    product: idea.product,
    title: idea.title,
    prompt: idea.prompt,
    shots: [...idea.shots],
    shotsChosen: undefined,
    caption: idea.caption,
    hashtags: [...idea.hashtags],
    cta: idea.cta,
  };
}

const sentences = (s: string) => s.match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()) ?? (s.trim() ? [s.trim()] : []);

const CLAIM_FOR: Record<Pillar, string> = {
  Product: "Handmade in Knysna, South Africa.",
  Lifestyle: "Handmade in Knysna, South Africa, for calm, considered homes.",
  Craftsmanship: "Every piece is handmade in Knysna, South Africa.",
  Education: "Handmade in Knysna, South Africa, to be used every day.",
  "Brand story": "Our cotton rope is sun-dyed by hand in small batches, without electricity.",
  Community: "Handmade in Knysna, South Africa.",
};

const QUESTION_FOR: Record<Pillar, string> = {
  Product: "Which colour would you choose for your home?",
  Lifestyle: "Where would this live in your home?",
  Craftsmanship: "Would you like to see more of how it's made?",
  Education: "Any questions about caring for your pieces? Ask below.",
  "Brand story": "What does slow, handmade mean to you?",
  Community: "Tag someone who would love this.",
};

/** Calm closing lines in the brand voice, by pillar. Kept short and quiet on purpose. */
const CLOSE_FOR: Record<Pillar, string[]> = {
  Product: ["Simple, soft and made to last.", "Made by hand, made to be used."],
  Lifestyle: ["Made by hand, for slow, everyday moments.", "Soft texture, quiet colour, a calmer home."],
  Craftsmanship: ["Slow hands, soft rope, one piece at a time.", "Made by hand, never rushed."],
  Education: ["Made to be used, every day.", "A little care goes a long way."],
  "Brand story": ["Small batches, sunlight and patient hands.", "Made slowly, by hand, in Knysna."],
  Community: ["Made by hand, shared with love.", "Thank you for bringing our pieces home."],
};

const CAPTION_STOP = new Set(
  "a an and the of to in on for with at by from is are be this that it its our your my we you i me us them they their as or but so into onto about over under up out just very really some more most then than show shows showing film filming post reel story stories video photo photos picture pictures shot shots clip clips idea new make made making use using get".split(" "),
);
const WEEKDAY = /\b(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?\b/i;
const MONTH = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b/i;

/** True when a heading only says when or what format, like "Tuesday - 8 Dec Reel", rather than what the post is about. */
export function isPlaceholderTitle(title: string): boolean {
  const rest = title
    .replace(WEEKDAY, " ")
    .replace(MONTH, " ")
    .replace(/\b(reel|story|stories|post|carousel|grid|feed|slot|idea|open|new|untitled)\b/gi, " ")
    .replace(/[\d\s\-–—:/.,#()]+/g, " ")
    .trim();
  return rest.length < 3;
}

const keywords = (s: string) =>
  (s.toLowerCase().match(/[a-z\u00c0-\u024f']+/g) ?? []).map((w) => w.replace(/'s$/, "").replace(/s$/, "")).filter((w) => w.length > 2 && !CAPTION_STOP.has(w));

/** Turns "show the placemats on a summer table" into "The placemats on a summer table." so it reads as a caption line. */
export function ideaLine(text: string): string {
  let t = (sentences(text)[0] ?? "").trim();
  t = t.replace(/^(please\s+)?(show(ing)?|film(ing)?|shoot(ing)?|capture|feature|post|share|do|make)\s+(a\s+|an\s+)?((reel|video|post|story|photo|clip|carousel)s?\s+)?(of|about|on|with|showing|where)?\s*/i, "");
  t = t.replace(/^(a\s+)?(reel|video|post|story|carousel)\s+(of|about|showing|on)\s+/i, "");
  t = t.replace(/[.!?…\s]+$/, "");
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1) + ".";
}

type CaptionSlot = Pick<Slot, "id" | "caption" | "pillar" | "title" | "captionOptions" | "prompt" | "product" | "format">;

/** Ideas from the bank whose own captions are closest to what this post is about. */
function nearestCaptions(slot: CaptionSlot, bank: Pick<Idea, "caption" | "title" | "prompt" | "pillar" | "product" | "format">[], about: string): string[] {
  const want = new Set(keywords(about));
  if (!want.size && !slot.product) return [];
  return bank
    .filter((i) => i.caption.trim())
    .map((i) => {
      const have = new Set(keywords(`${i.title} ${i.prompt} ${i.caption} ${i.product ?? ""}`));
      let score = 0;
      for (const w of want) if (have.has(w)) score += 2;
      if (slot.product && i.product === slot.product) score += 3;
      if (i.pillar === slot.pillar) score += 1;
      if (i.format === slot.format) score += 0.5;
      return { caption: i.caption.trim(), score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((x) => x.caption);
}

/**
 * Caption options, best first: the chosen idea's own caption, Claude's (when asked), then lines built from
 * what the person said the post is about, in the brand's calm voice, then the closest captions from the idea bank.
 * A heading that only names the day or format ("Tuesday - 8 Dec Reel") is never used as a caption.
 */
export function captionOptions(slot: Partial<CaptionSlot> & Pick<Slot, "caption" | "pillar" | "title">, ideaCaption?: string, bank: Pick<Idea, "caption" | "title" | "prompt" | "pillar" | "product" | "format">[] = []): string[] {
  const s = { id: "", prompt: "", format: "post", captionOptions: [], ...slot } as CaptionSlot;
  const base = (ideaCaption ?? s.caption ?? "").trim();
  const heading = isPlaceholderTitle(s.title) ? "" : s.title.trim();
  const about = (s.prompt ?? "").trim();
  // The chosen idea's caption already reads well, so build on it; otherwise build on what the person wrote.
  const line = base ? sentences(base)[0] ?? "" : ideaLine(about) || ideaLine(heading);
  const claim = CLAIM_FOR[s.pillar];
  const closes = CLOSE_FOR[s.pillar];
  const pick = (s.id.length + s.title.length) % closes.length;
  const close = closes[pick];
  const product = s.product ? `Our ${s.product.toLowerCase()}, ` : "";

  const built = line
    ? [
        base ? "" : `${line}\n\n${close}`,
        base.includes(claim.slice(0, 20)) ? "" : `${line}\n\n${claim}`,
        s.format === "story" ? "" : `${line}\n\n${product ? `${product}handmade in Knysna, South Africa.` : closes[(pick + 1) % closes.length]}\n\n${QUESTION_FOR[s.product ? "Product" : s.pillar]}`,
      ]
    : [];
  const options = [
    base,
    ...(s.captionOptions ?? []),
    ...built,
    ...nearestCaptions(s, bank, `${heading} ${about}`),
    // Nothing to go on yet: offer the bank's own captions for this kind of post, so there's still something good to pick.
    ...(!line && !base
      ? bank.filter((i) => i.pillar === s.pillar && i.caption.trim() && (!s.product || i.product === s.product)).sort((a, b) => Number(b.format === s.format) - Number(a.format === s.format)).slice(0, 3).map((i) => i.caption)
      : []),
  ];
  return [...new Set(options.map((o) => o.trim()).filter(Boolean))].slice(0, 7);
}

const CTAS: Record<Pillar, string[]> = {
  Product: ["Shop the range via the link in our bio.", "Send us a message to order yours.", "Save this for your next home refresh."],
  Lifestyle: ["Save this for styling inspiration.", "Shop the look via the link in our bio.", "Share this with someone setting up a new home."],
  Craftsmanship: ["Follow along to see what we make next.", "Shop handmade pieces via the link in our bio.", "Save this to remember how it's made."],
  Education: ["Save this for later.", "Share it with someone who'd find it useful.", "Questions? Ask us in the comments."],
  "Brand story": ["Follow along for more from our Knysna workspace.", "Shop the range via the link in our bio.", "Share our story with a friend."],
  Community: ["Tag a friend who'd love this.", "Share your Roopip pieces with #roopip.", "Tell us in the comments."],
};

/** Calls to action that fit what a post is about, matched on words in the caption and the idea. */
const CTA_RULES: { re: RegExp; ctas: (p: string) => string[] }[] = [
  { re: /\b(gift|gifts|gifting|present|presents|mother'?s day|valentine|stocking)\b/i, ctas: () => ["Save this for your gift list.", "Send this to someone you'd love to gift."] },
  { re: /\b(table|tablescape|dinner|lunch|brunch|breakfast|hosting|guests|setting|placemats?|runners?|coasters?|festive|christmas)\b/i, ctas: () => ["Save this for your next table setting.", "Shop the table via the link in our bio."] },
  { re: /\b(dye|dyed|dyeing|sun-dyed|batch|sewing|stitch|stitching|making|process|workspace|workbench|milla|behind the scenes)\b/i, ctas: () => ["Follow along to see what we make next.", "Save this to remember how it's made."] },
  { re: /\b(care|clean|wash|washing|look after|tips?|how to)\b/i, ctas: () => ["Save this, so it's there when you need it.", "Questions about care? Ask us below."] },
  { re: /\b(plant|planter|pot|windowsill|garden)\b/i, ctas: () => ["Save this for your next plant refresh.", "Shop planters via the link in our bio."] },
  { re: /\b(new|launch|collection|colourway|just in|introducing)\b/i, ctas: (p) => [`Shop the new ${p || "pieces"} via the link in our bio.`, "Follow along, more of this collection is coming."] },
  { re: /\b(home|room|shelf|living|bedroom|entrance|morning|slow|calm)\b/i, ctas: () => ["Save this for styling inspiration.", "Shop the look via the link in our bio."] },
  { re: /\b(stockist|shop|store|market|plett|sedgefield|knysna|visit)\b/i, ctas: () => ["Find us at our stockists, listed in our bio.", "Tag a friend you'd bring along."] },
];

/**
 * Call-to-action options, best first: the idea's own, then ones that fit the chosen caption and what the post is
 * about, then the pillar's defaults. If the caption already ends on a question, the call to action doesn't ask another.
 */
export function ctaOptions(
  slot: Pick<Slot, "pillar" | "cta" | "format"> & Partial<Pick<Slot, "caption" | "prompt" | "title" | "product" | "ctaOptions">>,
  ideaCta?: string,
): string[] {
  const caption = (slot.caption ?? "").trim();
  const heading = slot.title && !isPlaceholderTitle(slot.title) ? slot.title : "";
  const text = `${caption} ${slot.prompt ?? ""} ${heading} ${slot.product ?? ""}`;
  const product = slot.product?.toLowerCase() ?? "";
  const asks = /\?\s*$/.test(caption.replace(/[\s🤍🌿☀️]+$/u, ""));
  const linked = /link in (our )?bio/i.test(caption);
  const story = slot.format === "story" ? ["Tap the link sticker to shop.", "Reply to this story and tell us."] : [];
  const fitted = CTA_RULES.filter((r) => r.re.test(text)).flatMap((r) => r.ctas(product));
  const productCtas = product ? [`Shop our ${product} via the link in our bio.`, `Tell us which colour you'd choose for your ${product.replace(/s$/, "")}.`] : [];
  const options = [ideaCta ?? slot.cta, ...(slot.ctaOptions ?? []), ...story, ...fitted, ...productCtas, ...CTAS[slot.pillar]]
    .map((c) => (c ?? "").trim())
    .filter(Boolean)
    // The caption already asks a question: answer it with a soft nudge rather than a second question.
    .filter((c) => !(asks && c.endsWith("?")))
    .filter((c) => !(linked && /link in (our )?bio/i.test(c)));
  const out = [...new Set(options)];
  if (asks) out.splice((ideaCta ?? slot.cta)?.trim() ? 1 : 0, 0, "Tell us in the comments.");
  return [...new Set(out)].slice(0, 6);
}

/** Instagram allows at most 5 hashtags a post (since December 2025). */
export const HASHTAG_LIMIT = 5;

const PRODUCT_TAG: Record<string, string> = {
  Placemats: "#placemats",
  Trivets: "#trivets",
  Coasters: "#coasters",
  "Table Runner": "#tablerunner",
  "Round Bowls": "#ropebowl",
  "Oval Bowls": "#ropebowl",
  Planters: "#planters",
  "Clip-On Hangers": "#plantlover",
  Baskets: "#ropebasket",
  "Carrier Bags": "#ropebag",
};
const PILLAR_TAGS: Record<Pillar, string[]> = {
  Product: ["#homedecor", "#interiorstyling"],
  Lifestyle: ["#calmhome", "#slowliving", "#neutralinteriors"],
  Craftsmanship: ["#handmade", "#makersgonnamake"],
  Education: ["#homecare", "#interiortips"],
  "Brand story": ["#smallbusiness", "#knysna"],
  Community: ["#supportlocal", "#localislekker"],
};

/** Hashtag options, most useful first; the first five are picked by default. */
export function hashtagOptions(slot: Pick<Slot, "hashtags" | "pillar" | "product">): string[] {
  const tags = [
    "#roopip",
    ...slot.hashtags,
    slot.product ? PRODUCT_TAG[slot.product] : "",
    "#handmadeinknysna",
    ...PILLAR_TAGS[slot.pillar],
    ...BRAND.baseHashtags,
    "#madeinsouthafrica",
    "#ropedecor",
  ];
  return [...new Set(tags.filter(Boolean).map((t) => (t.startsWith("#") ? t : `#${t}`).toLowerCase()))];
}

export interface Mood {
  label: string;
  /** Words looked for in track names in the music folder. */
  words: string[];
  /** Search on Pixabay Music (free for commercial use, no credit needed). */
  search: string;
  /** Search in the free music library (Openverse); one or two words work best there. */
  free: string;
}

const MOODS: Record<Pillar, Mood[]> = {
  Craftsmanship: [
    { label: "Calm acoustic guitar", words: ["acoustic", "guitar", "calm"], search: "calm acoustic guitar", free: "acoustic" },
    { label: "Soft piano", words: ["piano", "soft"], search: "soft piano", free: "piano" },
  ],
  Lifestyle: [
    { label: "Warm lo-fi", words: ["lofi", "lo-fi", "chill", "warm"], search: "warm lofi", free: "chill" },
    { label: "Light jazz", words: ["jazz", "cafe"], search: "light jazz cafe", free: "jazz" },
  ],
  Product: [
    { label: "Minimal piano", words: ["piano", "minimal"], search: "minimal piano", free: "piano" },
    { label: "Elegant strings", words: ["strings", "elegant", "classical"], search: "elegant strings", free: "strings" },
  ],
  Education: [{ label: "Soft ambient", words: ["ambient", "soft", "calm"], search: "soft ambient", free: "ambient" }],
  "Brand story": [
    { label: "Gentle folk", words: ["folk", "gentle", "acoustic"], search: "gentle folk", free: "folk" },
    { label: "Cinematic strings", words: ["cinematic", "strings"], search: "cinematic emotional", free: "cinematic" },
  ],
  Community: [{ label: "Upbeat acoustic", words: ["upbeat", "happy", "acoustic"], search: "upbeat acoustic", free: "upbeat" }],
};

/** Moods that suit the post: calm and warm, never loud, to match the brand. */
export function moodsFor(slot: Pick<Slot, "pillar" | "format">): Mood[] {
  const own = MOODS[slot.pillar] ?? [];
  const extra = slot.format === "reel" ? MOODS.Lifestyle : MOODS.Product;
  return [...own, ...extra.filter((m) => !own.some((o) => o.label === m.label))].slice(0, 3);
}

export const pixabayUrl = (m: Mood) => `https://pixabay.com/music/search/${encodeURIComponent(m.search)}/`;

/** Ranks tracks in the music folder by how well their names fit the moods. */
export function rankTracks<T extends { name: string }>(tracks: T[], moods: Mood[]): { track: T; mood?: string }[] {
  return tracks
    .map((track) => {
      const n = track.name.toLowerCase();
      let best: { mood?: string; hits: number } = { hits: 0 };
      for (const m of moods) {
        const hits = m.words.filter((w) => n.includes(w)).length;
        if (hits > best.hits) best = { mood: m.label, hits };
      }
      return { track, mood: best.mood, hits: best.hits };
    })
    .sort((a, b) => b.hits - a.hits || a.track.name.localeCompare(b.track.name))
    .map(({ track, mood }) => ({ track, mood }));
}

/** The "Roopip: Ask Claude" runs start at these South African times (UTC+2) and take about 20 minutes. */
const CLAUDE_RUNS_SAST = [7 * 60 + 17, 12 * 60 + 17, 20 * 60 + 17];

/** When Claude will next pick up an Ask Claude request, as words like "today at about 12:40" (South African time). */
export function nextClaudeRun(now = new Date()): string {
  const sast = new Date(now.getTime() + 2 * 3600_000);
  const mins = sast.getUTCHours() * 60 + sast.getUTCMinutes();
  const next = CLAUDE_RUNS_SAST.find((m) => m > mins);
  const at = (m: number) => `${Math.floor((m + 20) / 60)}:${String((m + 20) % 60).padStart(2, "0")}`;
  return next === undefined ? `tomorrow at about ${at(CLAUDE_RUNS_SAST[0])}` : `today at about ${at(next)}`;
}
