import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo } from "react";
import { Tile } from "../components/Tile";
import { isCreated } from "../lib/planner";
import { GridPreview } from "../components/GridPreview";
import { addDays, dayName, shortDate, todayISO, weekStart } from "../lib/dates";
import { KIND_LABEL, lastDay, occurrences } from "../lib/events";
const WEEKS = 4;
export function Overview({ cal, events = [], onOpen, onYear, onCalendar }) {
    const today = todayISO();
    const start = weekStart(today);
    const end = addDays(start, 7 * WEEKS - 1);
    useEffect(() => {
        void cal.ensureRange(start, end);
    }, [start, end, cal.ensureRange]);
    const comingUp = useMemo(() => {
        const horizon = addDays(today, 60);
        return occurrences(events, today, horizon).filter((e) => lastDay(e) >= today && (e.start <= horizon || (e.submitBy ?? "9999") <= horizon)).slice(0, 6);
    }, [events, today]);
    const upcoming = useMemo(() => cal.slots.filter((s) => s.date >= start && s.date <= end), [cal.slots, start, end]);
    // Only posts that have been made or started: empty slots and untouched ideas live on the Calendar page.
    const created = useMemo(() => upcoming.filter(isCreated).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), [upcoming]);
    const soon = addDays(today, 3);
    const stats = {
        needMedia: upcoming.filter((s) => s.date >= today && s.date <= soon && s.status === "idea").length,
        review: upcoming.filter((s) => s.status === "review").length,
        ready: upcoming.filter((s) => s.status === "approved" || s.status === "scheduled").length,
        claude: upcoming.filter((s) => s.askClaude).length,
    };
    return (_jsxs("div", { className: "layout", children: [_jsxs("div", { children: [_jsxs("div", { className: "stats", children: [_jsxs("div", { className: "stat", children: [_jsx("div", { className: "n", children: stats.needMedia }), _jsx("div", { className: "l", children: "Need photos or video in the next 3 days" })] }), _jsxs("div", { className: "stat", children: [_jsx("div", { className: "n", children: stats.review }), _jsx("div", { className: "l", children: "Waiting for Carli's approval" })] }), _jsxs("div", { className: "stat", children: [_jsx("div", { className: "n", children: stats.ready }), _jsx("div", { className: "l", children: "Approved and ready" })] }), _jsxs("div", { className: "stat", children: [_jsx("div", { className: "n", children: stats.claude }), _jsx("div", { className: "l", children: "Marked \"Ask Claude\"" })] })] }), comingUp.length > 0 && (_jsxs("section", { className: "coming-up", children: [_jsxs("div", { className: "section-head", children: [_jsx("h3", { children: "Coming up in the next 60 days" }), _jsx("span", { className: "spacer" }), onYear && _jsx("button", { className: "btn small", onClick: onYear, children: "See the whole year" })] }), _jsx("div", { className: "coming-list", children: comingUp.map((e) => (_jsxs("div", { className: "coming-item", children: [_jsx("span", { className: `ym-swatch ev-${e.kind}` }), _jsxs("div", { children: [_jsx("b", { children: e.title }), _jsxs("div", { className: "ym-when", children: [shortDate(e.start), lastDay(e) !== e.start && ` to ${shortDate(lastDay(e))}`, " \u00B7 ", KIND_LABEL[e.kind]] }), e.submitBy && e.submitBy >= today && _jsxs("div", { className: "ym-task", children: ["\u2691 Submit the deal by ", shortDate(e.submitBy)] })] })] }, e.id))) })] })), _jsxs("div", { className: "section-head", children: [_jsx("h3", { children: "Your posts" }), _jsxs("span", { className: "hint", children: ["The next ", WEEKS, " weeks. Empty slots and ideas are on the Calendar."] }), _jsx("span", { className: "spacer" }), onCalendar && _jsx("button", { className: "btn small", onClick: onCalendar, children: "Open the calendar" })] }), created.length === 0 && (_jsxs("div", { className: "empty-posts", children: ["No posts made yet for the next ", WEEKS, " weeks.", " ", onCalendar && _jsx("button", { className: "linkish", onClick: onCalendar, children: "Start one on the Calendar" })] })), Array.from({ length: WEEKS }, (_, w) => {
                        const ws = addDays(start, 7 * w);
                        const we = addDays(ws, 6);
                        const posts = created.filter((s) => s.date >= ws && s.date <= we);
                        if (!posts.length)
                            return null;
                        return (_jsxs("section", { className: "week", children: [_jsxs("h3", { className: "week-title", children: [w === 0 ? "This week" : w === 1 ? "Next week" : `Week of ${shortDate(ws)}`, " \u00B7 ", shortDate(ws), " to ", shortDate(we)] }), _jsx("div", { className: "post-row", children: posts.map((s) => (_jsxs("div", { className: `post-cell${s.date < today ? " past" : ""}`, children: [_jsxs("div", { className: "post-day", children: [dayName(s.date), " ", shortDate(s.date)] }), _jsx(Tile, { slot: s, onOpen: onOpen })] }, s.id))) })] }, ws));
                    })] }), _jsxs("aside", { className: "ig", "aria-label": "Instagram grid preview", children: [_jsxs("div", { className: "ig-head", children: [_jsx("img", { className: "ig-avatar", src: "/apple-touch-icon.png", alt: "" }), _jsxs("div", { children: [_jsx("b", { children: "roopip" }), _jsx("div", { style: { fontSize: 12, color: "var(--muted)" }, children: "Grid preview" })] })] }), _jsx(GridPreview, { slots: cal.slots, onOpen: onOpen }), _jsx("p", { className: "ig-note", children: "Posted, scheduled and approved grid posts and reels, newest top-left in the order they go out, the way your profile will show them. Check the colours flow and no two neighbours look the same." })] })] }));
}
