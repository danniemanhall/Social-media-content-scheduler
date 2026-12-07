import { describe, expect, it } from "vitest";
import { guessArea, learn } from "./areas";
import { columnOf, mergeNotes, placeNote, type Note } from "./braindump";

const note = (id: string, p: Partial<Note> = {}): Note => ({ id, text: id, area: "other", areaBy: "brain", order: 10, createdAt: "2026-12-01", updatedAt: "2026-12-01T00:00:00Z", ...p });

describe("the brain", () => {
  it.each([
    ["Fix Amazon listing photos", "online"],
    ["Takealot restocking packaging", "online"],
    ["Dyeing the new batch", "stock"],
    ["Tagging", "stock"],
    ["Follow up with Plett shop about consignment", "clients"],
    ["Send invoice to Foundation", "clients"],
    ["Pay suppliers and VAT", "admin"],
    ["Wednesday sales report", "sales"],
    ["Get two more outlets on board", "sales"],
    ["Plan reel for the new colour", "social"],
    ["Gift influencer a basket with tracked link", "social"],
  ])("%s → %s", (text, area) => {
    expect(guessArea(text).area).toBe(area);
  });
  it("says it's not sure when nothing matches", () => {
    expect(guessArea("Call Johan").area).toBe("other");
  });
  it("learns your words", () => {
    const brain = learn({}, "Call Johan", "clients");
    expect(guessArea("Remind Johan about Friday", brain).area).toBe("clients");
  });
});

describe("board", () => {
  const monday = "2026-11-30";
  it("puts notes in the dump, on a weekday, or carries them over", () => {
    expect(columnOf(note("a"), monday, "2026-12-02")).toEqual({ col: "dump" });
    expect(columnOf(note("b", { day: "2026-12-01" }), monday, "2026-12-02")).toEqual({ col: "2026-12-01" });
    expect(columnOf(note("c", { day: "2026-11-25" }), monday, "2026-12-02")).toEqual({ col: "dump", carried: true });
    expect(columnOf(note("d", { day: "2026-11-25", done: true }), monday, "2026-12-02")).toBeNull();
    expect(columnOf(note("e", { day: "2026-12-08" }), monday, "2026-12-02")).toBeNull();
    expect(columnOf(note("f", { deleted: true }), monday, "2026-12-02")).toBeNull();
  });
  it("keeps the newest copy when two people edit", () => {
    const merged = mergeNotes([note("a", { text: "old" })], [note("a", { text: "new", updatedAt: "2026-12-02T00:00:00Z" })]);
    expect(merged.map((n) => n.text)).toEqual(["new"]);
  });
  it("drops a note into a day at a position", () => {
    const all = [note("a"), note("b", { day: "2026-12-01", order: 10 }), note("c", { day: "2026-12-01", order: 20 })];
    const changed = placeNote(all, "a", "2026-12-01", 1, "2026-12-03T00:00:00Z");
    const after = mergeNotes(all, changed).filter((n) => n.day === "2026-12-01").sort((x, y) => x.order - y.order);
    expect(after.map((n) => n.id)).toEqual(["b", "a", "c"]);
  });
});

import { doneByWeek, doneCsv, doneEntry, mergeDone, recycle } from "./braindump";
describe("done list", () => {
  it("logs the planned day, sends weekly notes back to the dump", () => {
    const n = note("w", { text: "Sales report", area: "sales", day: "2026-12-02", repeat: true });
    const e = doneEntry(n, "2026-12-03", "daniel@x.co");
    expect(e.day).toBe("2026-12-02");
    expect(e.repeat).toBe(true);
    const back = recycle(n);
    expect(back.day).toBeUndefined();
    expect(back.done).toBe(false);
  });
  it("counts a note planned for later as done today", () => {
    expect(doneEntry(note("x", { day: "2026-12-09" }), "2026-12-03", null).day).toBe("2026-12-03");
  });
  it("groups by week, skips unticked, keeps unticks after merging", () => {
    const a = doneEntry(note("a"), "2026-12-01", null);
    const b = doneEntry(note("b"), "2026-12-08", null);
    const merged = mergeDone([a, b], [{ ...b, undone: true }]);
    expect(doneByWeek(merged).map((w) => [w.monday, w.items.length])).toEqual([["2026-11-30", 1]]);
    expect(doneCsv(merged).split("\n")).toHaveLength(2);
  });
});

describe("note details", () => {
  it("keeps details text and drops empty or broken ones", async () => {
    const { cleanNotes } = await import("./braindump");
    const [a, b, c] = cleanNotes([note("a", { details: "- Navy scrunchie\n- Olive tote" }), note("b", { details: "   " }), { ...note("c"), details: 5 }]);
    expect(a.details).toBe("- Navy scrunchie\n- Olive tote");
    expect(b.details).toBeUndefined();
    expect(c.details).toBeUndefined();
  });
});
