import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { addDays, dayName, shortDate, todayISO, weekStart } from "../lib/dates";
import { FORMAT_LABEL, STATUS_LABEL } from "../lib/brand";
import { KIND_LABEL, lastDay, occurrences } from "../lib/events";
import { CARDS, cleanCards, dashboardKey, DEFAULT_CARDS, rhythmForWeek, toSaved } from "../lib/dashboard";
import { columnOf, planningDay, planningMonday } from "../lib/braindump";
import { AREAS } from "../lib/areas";
/** The landing page: one snapshot card per department, chosen and ordered by each person. */
export function Home({ bd, cal, events, store, email, go, onOpen }) {
    const today = todayISO();
    const ws = weekStart(today);
    const we = addDays(ws, 6);
    const key = dashboardKey(email);
    const [cards, setCards] = useState(null);
    const [editing, setEditing] = useState(false);
    useEffect(() => {
        let live = true;
        store
            .getSetting(key)
            .then((v) => live && setCards(cleanCards(v)))
            .catch(() => live && setCards(DEFAULT_CARDS));
        return () => {
            live = false;
        };
    }, [store, key]);
    useEffect(() => {
        void cal.ensureRange(ws, addDays(ws, 13));
    }, [ws, cal.ensureRange]);
    const save = (next) => {
        setCards(next);
        void store.setSetting(key, toSaved(next)).catch(() => undefined);
    };
    const toggle = (id) => cards && save(cards.includes(id) ? cards.filter((c) => c !== id) : [...cards, id]);
    const move = (id, by) => {
        if (!cards)
            return;
        const i = cards.indexOf(id);
        const j = i + by;
        if (i < 0 || j < 0 || j >= cards.length)
            return;
        const next = [...cards];
        [next[i], next[j]] = [next[j], next[i]];
        save(next);
    };
    const week = useMemo(() => cal.slots.filter((s) => s.date >= ws && s.date <= we).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), [cal.slots, ws, we]);
    const soon = addDays(today, 3);
    const stats = {
        needMedia: cal.slots.filter((s) => s.date >= today && s.date <= soon && s.status === "idea").length,
        review: cal.slots.filter((s) => s.date >= today && s.status === "review").length,
        ready: week.filter((s) => s.status === "approved" || s.status === "scheduled").length,
        posted: week.filter((s) => s.status === "posted").length,
    };
    const comingUp = useMemo(() => occurrences(events, today, addDays(today, 45)).filter((e) => lastDay(e) >= today).slice(0, 5), [events, today]);
    const rhythm = useMemo(() => rhythmForWeek(ws), [ws]);
    const plan = useMemo(() => {
        const day = planningDay(today);
        const live = bd.notes.map((n) => ({ n, c: columnOf(n, planningMonday(today), today) })).filter((x) => x.c);
        return {
            day,
            today: live.filter((x) => x.c.col === day).map((x) => x.n).sort((a, b) => Number(!!a.done) - Number(!!b.done) || a.order - b.order),
            dump: live.filter((x) => x.c.col === "dump").length,
            week: live.filter((x) => x.c.col !== "dump" && !x.n.done).length,
            // Weekly notes ticked off today have gone back to the braindump; still show the tick.
            repeatsDone: (bd.done[day.slice(0, 4)] ?? []).filter((e) => !e.undone && e.day === day && !bd.notes.some((n) => n.id === e.noteId && n.done && !n.deleted && n.day === day)),
            doneWeek: (bd.done[today.slice(0, 4)] ?? []).filter((e) => !e.undone && weekStart(e.day) === ws).length,
        };
    }, [bd.notes, bd.done, ws, today]);
    const hour = Number(new Intl.DateTimeFormat("en-ZA", { hour: "numeric", hour12: false, timeZone: "Africa/Johannesburg" }).format(new Date()));
    const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const social = (tab) => () => go({ dept: "social", tab });
    const render = (id) => {
        switch (id) {
            case "social-stats":
                return (_jsx(Card, { id: id, title: "Social media", action: "Open", onAction: social("overview"), children: _jsxs("div", { className: "snap-stats", children: [_jsx(Stat, { n: stats.needMedia, l: "need photos or video in the next 3 days", warn: stats.needMedia > 0 }), _jsx(Stat, { n: stats.review, l: "waiting for approval" }), _jsx(Stat, { n: stats.ready, l: "approved this week" }), _jsx(Stat, { n: stats.posted, l: "posted this week" })] }) }));
            case "social-week":
                return (_jsx(Card, { id: id, title: "This week's posts", action: "Calendar", onAction: social("calendar"), children: week.length === 0 ? (_jsx("p", { className: "muted", children: "Nothing planned this week yet." })) : (_jsx("ul", { className: "snap-list", children: week.map((s) => (_jsx("li", { children: _jsxs("button", { className: "linkish", onClick: () => onOpen(s), children: [_jsxs("span", { className: "when", children: [dayName(s.date).slice(0, 3), " ", s.time] }), _jsx("span", { className: "what", children: s.title || "Open slot" }), _jsxs("span", { className: `pill tiny st-${s.status}`, children: [FORMAT_LABEL[s.format], " \u00B7 ", STATUS_LABEL[s.status]] })] }) }, s.id))) })) }));
            case "coming-up":
                return (_jsx(Card, { id: id, title: "Campaigns and sales coming up", action: "Year ahead", onAction: social("year"), children: comingUp.length === 0 ? (_jsx("p", { className: "muted", children: "Nothing in the next 45 days." })) : (_jsx("ul", { className: "snap-list", children: comingUp.map((e) => (_jsxs("li", { children: [_jsx("span", { className: `ym-swatch ev-${e.kind}` }), _jsxs("span", { className: "what", children: [_jsx("b", { children: e.title }), " \u00B7 ", KIND_LABEL[e.kind]] }), _jsx("span", { className: "when", children: shortDate(e.start) })] }, e.id + e.start))) })) }));
            case "plan":
                return (_jsxs(Card, { id: id, title: plan.day === today ? "Today's plan" : "Monday's plan", action: "Braindump", onAction: () => go({ dept: "planner", tab: "overview" }), children: [plan.today.length === 0 && plan.repeatsDone.length === 0 ? (_jsxs("p", { className: "muted", children: ["Nothing planned yet. Drag notes onto ", plan.day === today ? "today" : "Monday", " on the braindump board."] })) : (_jsxs("ul", { className: "snap-list", children: [plan.today.map((n) => (_jsxs("li", { className: n.done ? "past" : undefined, children: [_jsx("button", { className: "plan-tick", "aria-label": n.done ? "Mark not done" : "Mark done", onClick: () => bd.toggleDone(n.id), children: n.done ? "✓" : "" }), _jsx("span", { className: "what", style: n.done ? { textDecoration: "line-through" } : undefined, children: n.text }), _jsx("span", { className: `area-chip tiny a-${n.area}`, children: AREAS.find((a) => a.id === n.area)?.short })] }, n.id))), plan.repeatsDone.map((e) => (_jsxs("li", { className: "past", children: [_jsx("span", { className: "plan-tick", children: "\u2713" }), _jsx("span", { className: "what", style: { textDecoration: "line-through" }, children: e.text }), _jsx("span", { className: `area-chip tiny a-${e.area}`, children: AREAS.find((a) => a.id === e.area)?.short })] }, e.id)))] })), _jsxs("p", { className: "muted small", children: [plan.doneWeek, " done this week \u00B7 ", plan.week, " still to do ", plan.day === today ? "this" : "next", " week \u00B7 ", plan.dump, " in the braindump"] })] }));
            case "rhythm":
                return (_jsx(Card, { id: id, title: "This week's rhythm", action: "Braindump", onAction: () => go({ dept: "planner", tab: "overview" }), children: _jsx("ul", { className: "snap-list", children: rhythm.map((r) => (_jsxs("li", { className: r.date < today ? "past" : r.date === today ? "today" : undefined, children: [_jsxs("span", { className: "when", children: [dayName(r.date).slice(0, 3), " ", shortDate(r.date)] }), _jsx("span", { className: `area-dot a-${r.area}` }), _jsxs("span", { className: "what", children: [_jsx("b", { children: r.title }), r.note && _jsxs("span", { className: "muted", children: [" \u00B7 ", r.note] })] })] }, r.date + r.title))) }) }));
            default:
                return null;
        }
    };
    function Card({ id, title, action, onAction, children }) {
        return (_jsxs("section", { className: "snap", style: { "--tone": `var(--${CARDS.find((c) => c.id === id)?.tone ?? "sand"})` }, children: [_jsxs("div", { className: "snap-head", children: [_jsx("span", { className: "snap-dot", "aria-hidden": "true" }), _jsx("h3", { children: title }), _jsx("span", { className: "spacer" }), editing ? (_jsxs(_Fragment, { children: [_jsx("button", { className: "btn small", "aria-label": "Move earlier", onClick: () => move(id, -1), children: "\u2191" }), _jsx("button", { className: "btn small", "aria-label": "Move later", onClick: () => move(id, 1), children: "\u2193" }), _jsx("button", { className: "btn small", onClick: () => toggle(id), children: "Hide" })] })) : (action && onAction && _jsxs("button", { className: "btn small", onClick: onAction, children: [action, " \u2192"] }))] }), children] }));
    }
    return (_jsxs("div", { className: "home", children: [_jsxs("div", { className: "hero", children: [_jsxs("div", { children: [_jsx("div", { className: "hero-date", children: new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Johannesburg" }).format(new Date()) }), _jsxs("h1", { children: [hello, firstName(email) && `, ${firstName(email)}`] }), _jsxs("div", { className: "hero-sub", children: ["Here's how Roopip is doing this week, ", shortDate(ws), " to ", shortDate(we), "."] })] }), _jsx("span", { className: "spacer" }), _jsx("button", { className: "btn", onClick: () => setEditing((e) => !e), children: editing ? "Done" : "Choose what I see" })] }), editing && cards && (_jsx("div", { className: "snap-picker", children: CARDS.map((c) => (_jsxs("label", { className: c.soon ? "soon" : undefined, children: [_jsx("input", { type: "checkbox", disabled: c.soon, checked: cards.includes(c.id), onChange: () => toggle(c.id) }), c.label, c.soon && _jsx("span", { className: "muted", children: " (coming soon)" })] }, c.id))) })), !cards ? (_jsx("p", { className: "muted", children: "Loading\u2026" })) : cards.length === 0 ? (_jsx("p", { className: "muted", children: "No cards chosen. Use \"Choose what I see\" to add some." })) : (_jsx("div", { className: "snap-grid", children: cards.map((c) => _jsx("div", { children: render(c) }, c)) }))] }));
}
/** "daniel@…" → "Daniel". Only for a friendly greeting. */
function firstName(email) {
    const n = (email ?? "").split("@")[0].split(/[._-]/)[0];
    return n.length > 1 ? n[0].toUpperCase() + n.slice(1) : "";
}
function Stat({ n, l, warn }) {
    return (_jsxs("div", { className: `snap-stat${warn ? " warn" : ""}`, children: [_jsx("div", { className: "n", children: n }), _jsx("div", { className: "l", children: l })] }));
}
export function ComingSoon({ label, text, tone }) {
    return (_jsxs("div", { className: "coming-soon", style: { "--tone": `var(--${tone})` }, children: [_jsx("h1", { children: label }), _jsx("p", { children: text }), _jsx("p", { className: "muted", children: "This department is planned for a later phase. Nothing here yet." })] }));
}
