import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { EventEditor, blankEvent } from "../components/EventEditor";
import { addDays, dayOfWeek, monthName, shortDate, todayISO, weekStart } from "../lib/dates";
import { KIND_LABEL, lastDay, occurrences, parseEvents } from "../lib/events";
import { DEFAULT_TEMPLATE } from "../lib/planner";
import { CHANNEL_LABEL } from "../lib/playbook";
import { kindOf } from "../components/Tile";
const MONTHS_AHEAD = 12;
function addMonths(firstOfMonth, n) {
    const y = Number(firstOfMonth.slice(0, 4));
    const m = Number(firstOfMonth.slice(5, 7)) - 1 + n;
    return `${y + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}-01`;
}
/** The whole year ahead on one scrolling page: events, sales, deal deadlines and the posting rhythm. */
export function YearScreen({ cal, ev, store, onOpen }) {
    const today = todayISO();
    const first = `${today.slice(0, 7)}-01`;
    const end = addDays(addMonths(first, MONTHS_AHEAD), -1);
    const [loaded, setLoaded] = useState([]);
    const [editing, setEditing] = useState(null);
    const [importing, setImporting] = useState(false);
    // Read the posts already planned, without planning new weeks.
    useEffect(() => {
        let live = true;
        store.load(first, end).then((s) => live && setLoaded(s)).catch(() => { });
        return () => { live = false; };
    }, [store, first, end]);
    const slotsByDay = useMemo(() => {
        const byId = new Map(loaded.map((s) => [s.id, s]));
        for (const s of cal.slots)
            if (s.date >= first && s.date <= end)
                byId.set(s.id, s);
        const out = new Map();
        for (const s of byId.values())
            out.set(s.date, [...(out.get(s.date) ?? []), s]);
        return out;
    }, [loaded, cal.slots, first, end]);
    const occ = useMemo(() => occurrences(ev.visible, first, end), [ev.visible, first, end]);
    const cadence = useMemo(() => {
        const byDow = new Map();
        for (const t of DEFAULT_TEMPLATE)
            if (!t.optional)
                byDow.set(t.dow, [...(byDow.get(t.dow) ?? []), t.kind]);
        return byDow;
    }, []);
    const edit = (o) => {
        const saved = ev.events.find((e) => e.id === ("eventId" in o ? o.eventId : o.id));
        if (saved)
            setEditing(saved);
    };
    return (_jsxs("div", { className: "year", children: [_jsxs("div", { className: "cal-toolbar", children: [_jsx("h2", { style: { marginRight: 8 }, children: "The year ahead" }), _jsx("button", { className: "btn primary small", onClick: () => setEditing(blankEvent(today)), children: "+ Add event or sale" }), _jsx("button", { className: "btn small", onClick: () => setImporting((v) => !v), "aria-expanded": importing, children: "Paste a year calendar" }), _jsx("span", { className: "spacer" }), _jsxs("div", { className: "legend", children: [["marketplace", "sale", "holiday", "campaign", "market", "launch"].map((k) => (_jsxs("span", { children: [_jsx("i", { className: `ev-${k}` }), KIND_LABEL[k]] }, k))), _jsx("span", { children: "\u2691 Deal deadline" })] })] }), _jsxs("p", { className: "hint-text", style: { marginTop: -6 }, children: ["Scroll down through the next 12 months. Click a day to add an event, or an event to change it. Dots show the posting rhythm: ", _jsx("span", { className: "yd reel" }), " reel ", _jsx("span", { className: "yd grid" }), " grid ", _jsx("span", { className: "yd story" }), " story. Filled dots are planned posts."] }), ev.error && _jsx("div", { className: "banner error", children: ev.error }), importing && _jsx(ImportBox, { onImport: (list) => { void ev.save(list); setImporting(false); } }), Array.from({ length: MONTHS_AHEAD }, (_, i) => {
                const m1 = addMonths(first, i);
                const mEnd = addDays(addMonths(m1, 1), -1);
                const gridStart = weekStart(m1);
                const gridEnd = addDays(weekStart(mEnd), 6);
                const days = [];
                for (let d = gridStart; d <= gridEnd; d = addDays(d, 1))
                    days.push(d);
                const monthEvents = occ.filter((e) => (e.start <= mEnd && lastDay(e) >= m1) || (e.submitBy && e.submitBy >= m1 && e.submitBy <= mEnd));
                return (_jsxs("section", { className: "ym", children: [_jsx("h3", { className: "ym-title", children: monthName(m1) }), _jsxs("div", { className: "ym-body", children: [_jsxs("div", { children: [_jsx("div", { className: "ym-dow", children: ["M", "T", "W", "T", "F", "S", "S"].map((d, j) => _jsx("div", { children: d }, j)) }), _jsx("div", { className: "ym-days", children: days.map((date) => {
                                                if (date.slice(0, 7) !== m1.slice(0, 7))
                                                    return _jsx("div", { className: "ym-day out" }, date);
                                                const on = occ.filter((e) => e.start <= date && lastDay(e) >= date);
                                                const deadlines = occ.filter((e) => e.submitBy === date);
                                                const planned = slotsByDay.get(date) ?? [];
                                                const kinds = planned.length
                                                    ? planned.map((s) => ({ kind: kindOf(s), slot: s }))
                                                    : date >= today ? (cadence.get(dayOfWeek(date)) ?? []).map((k) => ({ kind: k })) : [];
                                                return (_jsxs("div", { className: `ym-day ${date === today ? "today" : ""} ${date < today ? "past" : ""}`, onClick: () => setEditing(blankEvent(date)), title: `Add an event on ${shortDate(date)}`, children: [_jsxs("div", { className: "ym-num", children: [Number(date.slice(8, 10)), deadlines.length > 0 && _jsx("span", { className: "flag", title: deadlines.map((e) => `Submit ${e.title} deal`).join(", "), children: "\u2691" })] }), on.slice(0, 2).map((e) => (_jsx("button", { type: "button", className: `ym-ev ev-${e.kind} ${e.start === date ? "first" : ""} ${lastDay(e) === date ? "last" : ""}`, onClick: (x) => { x.stopPropagation(); edit(e); }, title: `${e.title}${e.estimated ? " (estimated dates)" : ""}`, children: (e.start === date || dayOfWeek(date) === 1) ? e.title : " " }, e.id))), on.length > 2 && _jsxs("div", { className: "ym-more", children: ["+", on.length - 2] }), _jsx("div", { className: "ym-dots", children: kinds.map((k, j) => (_jsx("button", { type: "button", className: `yd ${k.kind} ${k.slot ? "planned" : ""}`, title: k.slot ? `${k.slot.title} (${k.slot.status})` : `${k.kind} day`, onClick: (x) => { x.stopPropagation(); if (k.slot)
                                                                    onOpen(k.slot); }, "aria-label": k.slot ? k.slot.title : `${k.kind} day` }, j))) })] }, date));
                                            }) })] }), _jsxs("div", { className: "ym-list", children: [monthEvents.length === 0 && _jsx("p", { className: "hint-text", children: "Nothing on yet. A good month for evergreen styling, craft and customer stories." }), monthEvents.map((e) => (_jsxs("button", { type: "button", className: "ym-item", onClick: () => edit(e), children: [_jsx("span", { className: `ym-swatch ev-${e.kind}` }), _jsxs("span", { className: "ym-item-body", children: [_jsx("b", { children: e.title }), _jsxs("span", { className: "ym-when", children: [shortDate(e.start), lastDay(e) !== e.start && ` to ${shortDate(lastDay(e))}`, " \u00B7 ", KIND_LABEL[e.kind], e.estimated && _jsx("span", { className: "chip est", children: "estimate" })] }), e.submitBy && _jsxs("span", { className: "ym-task", children: ["\u2691 Submit the deal by ", shortDate(e.submitBy)] }), e.channels?.length ? _jsx("span", { className: "ym-when", children: e.channels.map((c) => CHANNEL_LABEL[c]).join(" · ") }) : null, e.notes && _jsx("span", { className: "ym-notes", children: e.notes })] })] }, e.id)))] })] })] }, m1));
            }), editing && (_jsx(EventEditor, { event: editing, onSave: (e) => void ev.save([e]), onRemove: (id) => void ev.remove(id), onClose: () => setEditing(null) }))] }));
}
function ImportBox({ onImport }) {
    const [text, setText] = useState("");
    const parsed = useMemo(() => parseEvents(text), [text]);
    return (_jsxs("div", { className: "card import-box", children: [_jsx("h3", { children: "Paste your year calendar" }), _jsxs("p", { className: "hint-text", children: ["One event per line: the date (or \"start to end\"), the name, then any notes. Copying rows straight from a Google Sheet works too. For example: ", _jsx("code", { children: "2027-03-01 to 2027-03-07, Autumn sale in the shop, 20% off placemats" })] }), _jsx("textarea", { value: text, onChange: (e) => setText(e.target.value), rows: 8, placeholder: "14 Feb 2027, Valentine's table for two\n2027-04-10 to 2027-04-11, Knysna Easter market, stall 12" }), text.trim() && (_jsxs("p", { className: "hint-text", children: [parsed.events.length, " event", parsed.events.length === 1 ? "" : "s", " found", parsed.skipped.length > 0 && `, ${parsed.skipped.length} line${parsed.skipped.length === 1 ? "" : "s"} skipped (no date or name): ${parsed.skipped.slice(0, 2).join(" / ")}`] })), parsed.events.length > 0 && (_jsxs("ul", { className: "import-preview", children: [parsed.events.slice(0, 12).map((e) => (_jsxs("li", { children: [_jsxs("b", { children: [shortDate(e.start), e.end ? ` to ${shortDate(e.end)}` : ""] }), " ", e.title, " ", _jsx("span", { className: "chip", children: KIND_LABEL[e.kind] })] }, e.id))), parsed.events.length > 12 && _jsxs("li", { children: ["\u2026and ", parsed.events.length - 12, " more"] })] })), _jsxs("button", { className: "btn primary", disabled: !parsed.events.length, onClick: () => onImport(parsed.events), children: ["Add ", parsed.events.length || "", " to the calendar"] })] }));
}
