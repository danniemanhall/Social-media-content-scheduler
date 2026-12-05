import { describe, expect, it } from "vitest";
import { toSaved, cleanCards, dashboardKey, DEFAULT_CARDS, parseRoute, rhythmForWeek, routeHash } from "./dashboard";
describe("routes", () => {
    it("opens the dashboard by default", () => {
        expect(parseRoute("")).toEqual({ dept: "home", tab: "overview" });
        expect(parseRoute("#nonsense")).toEqual({ dept: "home", tab: "overview" });
    });
    it("keeps old social media links working", () => {
        expect(parseRoute("#calendar")).toEqual({ dept: "social", tab: "calendar" });
        expect(parseRoute("#brief")).toEqual({ dept: "social", tab: "brief" });
    });
    it("round-trips department routes", () => {
        for (const h of ["#home", "#social/year", "#sales", "#planner", "#clients"])
            expect(routeHash(parseRoute(h))).toBe(h);
        expect(parseRoute("#social")).toEqual({ dept: "social", tab: "overview" });
    });
});
describe("cards", () => {
    it("drops unknown, coming-soon and repeated cards", () => {
        expect(cleanCards(toSaved(["rhythm", "sales-target", "x", "rhythm", "social-stats"]))).toEqual(["rhythm", "social-stats"]);
        expect(cleanCards(null)).toEqual(DEFAULT_CARDS);
        expect(cleanCards(toSaved([]))).toEqual([]);
    });
    it("shows a card that's new since you last chose, once", () => {
        expect(cleanCards(["rhythm"])).toEqual(["plan", "rhythm"]);
        expect(cleanCards(toSaved(["rhythm"]))).toEqual(["rhythm"]);
    });
    it("makes a valid settings key per person", () => {
        expect(dashboardKey("Daniel@Example.co.za")).toBe("dashboard:daniel_example.co.za");
        expect(dashboardKey(null)).toBe("dashboard:me");
        expect(dashboardKey("a".repeat(200)).length).toBe(100);
    });
});
describe("rhythm", () => {
    it("has Monday's meeting and Wednesday's sales reports", () => {
        const r = rhythmForWeek("2026-11-30");
        expect(r.map((x) => [x.date, x.title])).toEqual([
            ["2026-11-30", "Foundation meeting"],
            ["2026-12-02", "Sales reports"],
        ]);
    });
    it("adds payments in the week of the 25th", () => {
        const r = rhythmForWeek("2026-12-21");
        expect(r.find((x) => x.title === "Make payments")?.date).toBe("2026-12-25");
    });
});
