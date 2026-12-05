import { describe, expect, it } from "vitest";
import { applyIdea, captionOptions, ctaOptions, hashtagOptions, HASHTAG_LIMIT, ideaLine, isPlaceholderTitle, moodsFor, nextClaudeRun, rankIdeas, rankTracks } from "./postSuggest";
import { openSlot, slotFromIdea } from "./planner";
import { IDEAS } from "./ideas";

const story = openSlot("2026-12-02", "10:00", "story", "s1");

describe("rankIdeas", () => {
  it("only offers ideas of the slot's format, and both grid layouts for a grid slot", () => {
    expect(rankIdeas(story, IDEAS, []).every((r) => r.idea.format === "story")).toBe(true);
    const grid = rankIdeas(openSlot("2026-12-03", "12:30", "post", "g1"), IDEAS, []);
    expect(new Set(grid.map((r) => r.idea.format))).toEqual(new Set(["post", "carousel"]));
  });

  it("keeps seasonal ideas to their months", () => {
    const june = rankIdeas({ ...story, date: "2026-06-03" }, IDEAS, []);
    for (const r of june) if (r.idea.months?.length) expect(r.idea.months).toContain(6);
  });

  it("puts ideas used in the last 8 weeks last", () => {
    const top = rankIdeas(story, IDEAS, [])[0].idea;
    const used = slotFromIdea(top, "2026-11-20", "10:00", "used");
    const again = rankIdeas(story, IDEAS, [used]);
    expect(again[0].idea.id).not.toBe(top.id);
    expect(again.at(-1)!.idea.id).toBe(top.id);
  });

  it("puts ideas matching what was typed first", () => {
    const r = rankIdeas(story, IDEAS, [], "planters");
    expect(r[0].matched).toBe(true);
    expect(`${r[0].idea.title} ${r[0].idea.prompt} ${r[0].idea.product}`.toLowerCase()).toContain("planter");
  });
});

describe("words", () => {
  const idea = IDEAS.find((i) => i.format === "post")!;
  const slot = applyIdea(openSlot("2026-12-03", "12:30", "post", "g1"), idea);

  it("copies the idea in, keeping the slot's date and id", () => {
    expect(slot.title).toBe(idea.title);
    expect(slot.id).toBe("g1");
    expect(slot.date).toBe("2026-12-03");
  });

  it("offers several different captions and calls to action, the idea's own first", () => {
    const caps = captionOptions(slot);
    expect(caps[0]).toBe(idea.caption);
    expect(caps.length).toBeGreaterThanOrEqual(3);
    expect(new Set(caps).size).toBe(caps.length);
    expect(ctaOptions(slot)[0]).toBe(idea.cta);
  });

  it("writes captions from the person's own idea, never from a day-and-format heading", () => {
    const own = { ...openSlot("2026-12-08", "17:00", "reel", "r1"), title: "Tuesday - 8 Dec Reel", prompt: "Show the new placemats on a summer table, ready for festive lunch", product: "Placemats" as const };
    const caps = captionOptions(own, undefined, IDEAS);
    expect(caps.length).toBeGreaterThanOrEqual(3);
    expect(caps.some((c) => c.includes("Tuesday"))).toBe(false);
    expect(caps[0].startsWith("The new placemats on a summer table, ready for festive lunch.")).toBe(true);
    expect(caps.some((c) => /placemat|table/i.test(c) && !c.startsWith("The new"))).toBe(true);
    expect(new Set(caps).size).toBe(caps.length);
  });

  it("knows a placeholder heading and tidies an idea into a caption line", () => {
    expect(isPlaceholderTitle("Tuesday - 8 Dec Reel")).toBe(true);
    expect(isPlaceholderTitle("Festive table, slow lunch")).toBe(false);
    expect(ideaLine("film a reel of Milla dyeing rope in the sun")).toBe("Milla dyeing rope in the sun.");
  });

  it("says when Claude's next run is, in South African time", () => {
    expect(nextClaudeRun(new Date("2026-12-05T08:00:00Z"))).toBe("today at about 12:37");
    expect(nextClaudeRun(new Date("2026-12-05T19:00:00Z"))).toBe("tomorrow at about 7:37");
  });

  it("matches calls to action to the caption and idea, with no second question", () => {
    const own = { ...openSlot("2026-12-08", "17:00", "reel", "r1"), pillar: "Lifestyle" as const, title: "Tuesday - 8 Dec Reel", prompt: "Show the new placemats on a summer table, ready for festive lunch", product: "Placemats" as const, cta: "" };
    const ctas = ctaOptions({ ...own, caption: "The new placemats on a summer table.\n\nMade by hand, for slow, everyday moments." });
    expect(ctas.slice(0, 3).some((c) => /table setting|gift/i.test(c))).toBe(true);
    const asked = ctaOptions({ ...own, caption: "Our placemats, handmade in Knysna.\n\nWhich colour would you choose for your home?" });
    expect(asked.some((c) => c.endsWith("?"))).toBe(false);
    expect(asked).toContain("Tell us in the comments.");
    const process = ctaOptions({ ...openSlot("2026-12-09", "10:00", "reel", "r2"), pillar: "Craftsmanship" as const, prompt: "Milla dyeing rope in the sun", cta: "", caption: "" });
    expect(process[0]).toBe("Follow along to see what we make next.");
  });

  it("suggests hashtags led by #roopip, with no repeats", () => {
    const tags = hashtagOptions(slot);
    expect(tags[0]).toBe("#roopip");
    expect(tags.length).toBeGreaterThanOrEqual(HASHTAG_LIMIT);
    expect(new Set(tags).size).toBe(tags.length);
  });
});

describe("music", () => {
  it("matches tracks to the post's moods by name", () => {
    const moods = moodsFor({ pillar: "Craftsmanship", format: "reel" });
    const r = rankTracks([{ name: "Upbeat pop.mp3" }, { name: "Calm acoustic guitar - morning.mp3" }], moods);
    expect(r[0].track.name).toContain("acoustic");
    expect(r[0].mood).toBeTruthy();
  });
});
