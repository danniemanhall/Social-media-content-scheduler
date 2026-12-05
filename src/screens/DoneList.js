import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { addDays, dayName, shortDate, todayISO, weekStart } from "../lib/dates";
import { AREAS } from "../lib/areas";
import { doneByWeek, doneCsv } from "../lib/braindump";
/** Everything ticked off on the braindump, by year and week: for looking back, reporting and accountability. */
export function DoneList({ bd }) {
    const today = todayISO();
    const thisYear = Number(today.slice(0, 4));
    const [year, setYear] = useState(String(thisYear));
    const [area, setArea] = useState(null);
    const { loadYear } = bd;
    useEffect(() => {
        void loadYear(year);
    }, [year, loadYear]);
    const all = useMemo(() => (bd.done[year] ?? []).filter((e) => !e.undone), [bd.done, year]);
    const entries = area ? all.filter((e) => e.area === area) : all;
    const weeks = useMemo(() => doneByWeek(entries), [entries]);
    const thisWeek = all.filter((e) => weekStart(e.day) === weekStart(today)).length;
    const weeksWithDone = new Set(all.map((e) => weekStart(e.day))).size;
    const byArea = AREAS.map((a) => ({ ...a, n: all.filter((e) => e.area === a.id).length })).filter((a) => a.n);
    const max = Math.max(1, ...byArea.map((a) => a.n));
    const download = () => {
        const blob = new Blob([doneCsv(entries)], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `roopip-done-${year}${area ? `-${area}` : ""}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };
    return (_jsxs("div", { className: "done", children: [_jsxs("div", { className: "done-head", children: [_jsx("select", { value: year, onChange: (e) => setYear(e.target.value), "aria-label": "Year", children: [thisYear, thisYear - 1, thisYear - 2].map((y) => (_jsx("option", { value: y, children: y }, y))) }), _jsx("span", { className: "spacer" }), _jsx("button", { className: "btn small", onClick: download, disabled: !entries.length, children: "Download as spreadsheet (CSV)" })] }), _jsxs("div", { className: "done-stats", children: [_jsxs("div", { className: "snap-stat a-sales", style: { "--tone": "var(--area-sales)" }, children: [_jsx("div", { className: "n", children: all.length }), _jsxs("div", { className: "l", children: ["done in ", year] })] }), year === String(thisYear) && (_jsxs("div", { className: "snap-stat", style: { "--tone": "var(--area-social)" }, children: [_jsx("div", { className: "n", children: thisWeek }), _jsx("div", { className: "l", children: "done this week" })] })), _jsxs("div", { className: "snap-stat", style: { "--tone": "var(--area-stock)" }, children: [_jsx("div", { className: "n", children: weeksWithDone ? Math.round(all.length / weeksWithDone) : 0 }), _jsx("div", { className: "l", children: "a week on average" })] }), _jsxs("div", { className: "done-bars", children: [byArea.length === 0 && _jsx("p", { className: "muted", children: "Tick notes off on the board and they'll show up here." }), byArea.map((a) => (_jsxs("button", { className: `done-bar a-${a.id}${area && area !== a.id ? " dim" : ""}`, "aria-pressed": area === a.id, onClick: () => setArea((x) => (x === a.id ? null : a.id)), children: [_jsx("span", { className: "lbl", children: a.short }), _jsx("span", { className: "track", children: _jsx("span", { className: "fill", style: { width: `${(a.n / max) * 100}%` } }) }), _jsx("b", { children: a.n })] }, a.id)))] })] }), weeks.map(({ monday, items }) => (_jsxs("section", { className: "done-week", children: [_jsxs("h3", { children: [monday === weekStart(today) ? "This week" : `Week of ${shortDate(monday)}`, _jsxs("span", { className: "muted", children: [" \u00B7 ", shortDate(monday), " to ", shortDate(addDays(monday, 6)), " \u00B7 ", items.length, " done"] })] }), _jsx("ul", { children: items.map((e) => (_jsxs("li", { children: [_jsxs("span", { className: "when", children: [dayName(e.day).slice(0, 3), " ", shortDate(e.day)] }), _jsx("span", { className: `area-dot a-${e.area}` }), _jsx("span", { className: "what", children: e.text }), e.by && _jsx("span", { className: "muted by", children: e.by.split("@")[0] }), _jsx("button", { className: "done-remove", "aria-label": `Remove "${e.text}" from the done list`, title: "Ticked by mistake? Remove it from the done list", onClick: () => bd.removeDone(e), children: "\u00D7" })] }, e.id))) })] }, monday)))] }));
}
