import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { DayCell } from "../components/DayCell";
import { addDays, monthName, shortDate, todayISO, weekStart } from "../lib/dates";
import { lastDay, occurrences } from "../lib/events";
import { EventEditor } from "../components/EventEditor";
export function CalendarScreen({ cal, ev, onOpen }) {
    const [editing, setEditing] = useState(null);
    const [view, setView] = useState("month");
    const [anchor, setAnchor] = useState(todayISO());
    const monthStart = `${anchor.slice(0, 7)}-01`;
    const gridStart = view === "month" ? weekStart(monthStart) : weekStart(anchor);
    const nextMonth = addDays(monthStart, 32).slice(0, 7) + "-01";
    const gridEnd = view === "month" ? addDays(weekStart(addDays(nextMonth, -1)), 6) : addDays(gridStart, 6);
    useEffect(() => {
        void cal.ensureRange(gridStart, gridEnd);
    }, [gridStart, gridEnd, cal.ensureRange]);
    const days = useMemo(() => {
        const out = [];
        for (let d = gridStart; d <= gridEnd; d = addDays(d, 1))
            out.push(d);
        return out;
    }, [gridStart, gridEnd]);
    const occ = useMemo(() => (ev ? occurrences(ev.visible, gridStart, gridEnd) : []), [ev, gridStart, gridEnd]);
    const openEvent = (id) => {
        const saved = ev?.events.find((e) => e.id === id);
        if (saved)
            setEditing(saved);
    };
    const step = (dir) => {
        if (view === "week")
            setAnchor(addDays(anchor, 7 * dir));
        else
            setAnchor(dir > 0 ? nextMonth : addDays(monthStart, -1).slice(0, 7) + "-01");
    };
    const title = view === "month" ? monthName(monthStart) : `${shortDate(gridStart)} to ${shortDate(gridEnd)}`;
    return (_jsxs("div", { children: [_jsxs("div", { className: "cal-toolbar", children: [_jsx("h2", { style: { minWidth: 220 }, children: title }), _jsx("button", { className: "btn small", onClick: () => step(-1), "aria-label": "Previous", children: "\u2039" }), _jsx("button", { className: "btn small", onClick: () => setAnchor(todayISO()), children: "Today" }), _jsx("button", { className: "btn small", onClick: () => step(1), "aria-label": "Next", children: "\u203A" }), _jsxs("div", { className: "seg", role: "group", "aria-label": "View", children: [_jsx("button", { "aria-pressed": view === "month", onClick: () => setView("month"), children: "Month" }), _jsx("button", { "aria-pressed": view === "week", onClick: () => setView("week"), children: "Week" })] }), _jsx("span", { className: "spacer" }), _jsxs("div", { className: "legend", children: [_jsxs("span", { children: [_jsx("i", { style: { background: "var(--reel)" } }), "Reel"] }), _jsxs("span", { children: [_jsx("i", { style: { background: "var(--grid)" } }), "Grid post"] }), _jsxs("span", { children: [_jsx("i", { style: { background: "var(--story)" } }), "Story"] })] })] }), _jsx("p", { style: { color: "var(--muted)", fontSize: 13, marginTop: -6 }, children: "Drag a post to another day. Use + on a day to add one." }), _jsx("div", { className: "dow-row", children: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => _jsx("div", { children: d }, d)) }), _jsx("div", { className: `days ${view === "month" ? "month" : "weekview"}`, children: days.map((date) => (_jsx(DayCell, { date: date, other: view === "month" && date.slice(0, 7) !== monthStart.slice(0, 7), slots: cal.slots.filter((s) => s.date === date), onOpen: onOpen, onMove: (id, d) => void cal.move(id, d), onAdd: async (d, f) => onOpen(await cal.add(d, f)), events: occ.filter((e) => e.start <= date && lastDay(e) >= date), deadlines: occ.filter((e) => e.submitBy === date), onEvent: (e) => openEvent(e.eventId) }, date))) }), editing && ev && (_jsx(EventEditor, { event: editing, onSave: (e) => void ev.save([e]), onRemove: (id) => void ev.remove(id), onClose: () => setEditing(null) }))] }));
}
