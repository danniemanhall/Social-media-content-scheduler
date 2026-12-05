import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useRef, useState } from "react";
import { addDays, dayName, shortDate, todayISO, weekStart } from "../lib/dates";
import { AREAS, areaLabel, guessArea } from "../lib/areas";
import { columnOf, newNote, placeNote, planningMonday, weekDays } from "../lib/braindump";
import { DoneList } from "./DoneList";
import { rhythmForWeek } from "../lib/dashboard";
const DRAG_TYPE = "text/x-roopip-note";
/** A Trello-style board: dump every thought as a sticky note, then drag notes onto Monday to Friday. */
export function BraindumpScreen({ bd }) {
    const today = todayISO();
    const [monday, setMonday] = useState(() => planningMonday(today));
    const days = weekDays(monday);
    const [draft, setDraft] = useState("");
    const [filter, setFilter] = useState(null);
    const [dragId, setDragId] = useState(null);
    const [over, setOver] = useState(null);
    const inputRef = useRef(null);
    const [undo, setUndo] = useState(null);
    const [view, setView] = useState("board");
    const [cheer, setCheer] = useState(null);
    const cheerTimer = useRef();
    const tick = (n) => {
        bd.toggleDone(n.id);
        if (!n.done) {
            setCheer(`Nice! "${n.text}" is on your done list.`);
            window.clearTimeout(cheerTimer.current);
            cheerTimer.current = window.setTimeout(() => setCheer(null), 3500);
        }
    };
    const doneThisYear = bd.done[today.slice(0, 4)] ?? [];
    /** Ticked-off tasks for a day whose note has since gone back to the braindump or been cleared: still shown, crossed out. */
    const repeatsDoneOn = (day) => doneThisYear.filter((e) => !e.undone && e.day === day && !bd.notes.some((n) => n.id === e.noteId && n.done && !n.deleted && n.day === day));
    const remove = (n) => {
        bd.update(n.id, { deleted: true });
        setUndo(n);
    };
    const guess = draft.trim() ? guessArea(draft, bd.brain) : null;
    const columns = useMemo(() => {
        const cols = { dump: [] };
        for (const d of days)
            cols[d] = [];
        for (const n of bd.notes) {
            const c = columnOf(n, monday, today);
            if (c)
                cols[c.col].push({ note: n, carried: c.carried });
        }
        for (const k of Object.keys(cols))
            cols[k].sort((a, b) => Number(!!a.note.done) - Number(!!b.note.done) || a.note.order - b.note.order);
        return cols;
    }, [bd.notes, monday, today, days.join()]);
    const rhythm = useMemo(() => rhythmForWeek(monday), [monday]);
    const add = () => {
        // One thought per line, so a whole list can be pasted in at once.
        const lines = draft.split("\n").map((l) => l.replace(/^\s*[-•*\d.)]+\s*/, "").trim()).filter(Boolean);
        if (!lines.length)
            return;
        const base = Date.now();
        bd.save(lines.map((l, i) => ({ ...newNote(l, guessArea(l, bd.brain).area), order: -(base + lines.length - i) })));
        setDraft("");
        inputRef.current?.focus();
    };
    const drop = (col, index) => {
        if (dragId)
            bd.save(placeNote(bd.notes, dragId, col, index));
        setDragId(null);
        setOver(null);
    };
    const onColDragOver = (e, col) => {
        if (!e.dataTransfer.types.includes(DRAG_TYPE))
            return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        // Work out where among the notes the pointer is.
        const cards = [...e.currentTarget.querySelectorAll("[data-note]")].filter((el) => el.dataset.note !== dragId);
        let index = cards.length;
        for (let i = 0; i < cards.length; i++) {
            const r = cards[i].getBoundingClientRect();
            if (e.clientY < r.top + r.height / 2) {
                index = i;
                break;
            }
        }
        if (over?.col !== col || over.index !== index)
            setOver({ col, index });
    };
    const counts = useMemo(() => {
        const c = {};
        for (const k of Object.keys(columns))
            for (const { note } of columns[k])
                if (!note.done)
                    c[note.area] = (c[note.area] ?? 0) + 1;
        return c;
    }, [columns]);
    const renderCol = (col, title, sub) => {
        const items = columns[col] ?? [];
        const shown = items.filter(({ note }) => !filter || note.area === filter);
        const dropAt = over?.col === col ? over.index : -1;
        return (_jsxs("section", { className: `bd-col${col === "dump" ? " dump" : ""}${col === today ? " today" : ""}${over?.col === col ? " over" : ""}`, onDragOver: (e) => onColDragOver(e, col), onDragLeave: (e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null), onDrop: (e) => {
                e.preventDefault();
                drop(col, over?.col === col ? over.index : items.length);
            }, children: [_jsxs("header", { className: "bd-col-head", children: [_jsx("div", { children: title }), sub] }), col !== "dump" &&
                    rhythm
                        .filter((r) => r.date === col)
                        .map((r) => (_jsxs("div", { className: "bd-rhythm", style: { "--tone": `var(--area-${r.area})` }, title: r.note, children: ["\u21BB ", r.title] }, r.title))), _jsxs("div", { className: "bd-notes", children: [shown.map(({ note, carried }, i) => (_jsxs("div", { children: [dropAt === i && _jsx("div", { className: "bd-drop-line" }), _jsx(Sticky, { note: note, carried: carried, days: days, dragging: dragId === note.id, onDragStart: (e) => {
                                        e.dataTransfer.setData(DRAG_TYPE, note.id);
                                        e.dataTransfer.effectAllowed = "move";
                                        setDragId(note.id);
                                    }, onDragEnd: () => {
                                        setDragId(null);
                                        setOver(null);
                                    }, bd: bd, onDelete: remove, onTick: tick })] }, note.id))), dropAt >= shown.length && _jsx("div", { className: "bd-drop-line" }), col !== "dump" &&
                            repeatsDoneOn(col).map((e) => (_jsxs("div", { className: `bd-done-ghost a-${e.area}`, title: "Done. This note has gone back to the braindump or been cleared, and it's on your done list.", children: ["\u2713 ", e.text] }, e.id))), shown.length === 0 && (col === "dump" || !repeatsDoneOn(col).length) && _jsx("div", { className: "bd-empty", children: col === "dump" ? "Nothing here. Dump a thought above." : "Drag notes here" })] })] }));
    };
    return (_jsxs("div", { className: "bd", children: [_jsxs("div", { className: "bd-capture", children: [_jsx("textarea", { ref: inputRef, rows: draft.includes("\n") ? 4 : 1, placeholder: "Dump a thought and press Enter (or paste a list)", value: draft, onChange: (e) => setDraft(e.target.value), onKeyDown: (e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                add();
                            }
                        }, onPaste: (e) => {
                            const t = e.clipboardData.getData("text");
                            if (t.includes("\n")) {
                                e.preventDefault();
                                setDraft((d) => (d ? `${d}\n${t}` : t).trim());
                            }
                        } }), guess && !draft.includes("\n") && (_jsxs("span", { className: `bd-guess area-chip a-${guess.area}`, title: "The brain's guess. You can change it on the note.", children: [guess.sure ? "" : "maybe ", areaLabel(guess.area)] })), _jsx("button", { className: "btn primary", onClick: add, disabled: !draft.trim(), children: "Add" })] }), _jsxs("div", { className: "seg bd-views", children: [_jsx("button", { "aria-pressed": view === "board", onClick: () => setView("board"), children: "Board" }), _jsxs("button", { "aria-pressed": view === "done", onClick: () => setView("done"), children: ["Done list", doneThisYear.filter((e) => !e.undone).length ? ` · ${doneThisYear.filter((e) => !e.undone).length}` : ""] })] }), cheer && _jsxs("div", { className: "bd-cheer", children: ["\u2713 ", cheer] }), view === "done" ? (_jsx(DoneList, { bd: bd })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "bd-toolbar", children: [_jsxs("div", { className: "bd-legend", children: [AREAS.filter((a) => a.id !== "other" || counts.other).map((a) => (_jsxs("button", { className: `area-chip a-${a.id}${filter && filter !== a.id ? " dim" : ""}`, "aria-pressed": filter === a.id, title: a.hint, onClick: () => setFilter((f) => (f === a.id ? null : a.id)), children: [a.short, counts[a.id] ? _jsx("b", { children: counts[a.id] }) : null] }, a.id))), filter && (_jsx("button", { className: "linkish", onClick: () => setFilter(null), children: "Show all" }))] }), _jsx("span", { className: "spacer" }), _jsxs("div", { className: "bd-week", children: [_jsx("button", { className: "btn small", "aria-label": "Previous week", onClick: () => setMonday(addDays(monday, -7)), children: "\u2039" }), _jsx("button", { className: "btn small", onClick: () => setMonday(planningMonday(today)), disabled: monday === planningMonday(today), children: planningMonday(today) === weekStart(today) ? "This week" : "Next week" }), _jsx("button", { className: "btn small", "aria-label": "Next week", onClick: () => setMonday(addDays(monday, 7)), children: "\u203A" }), _jsxs("span", { className: "bd-week-label", children: [shortDate(monday), " to ", shortDate(addDays(monday, 4))] })] })] }), undo && (_jsxs("div", { className: "bd-undo", children: ["Deleted \"", undo.text.length > 40 ? `${undo.text.slice(0, 40)}…` : undo.text, "\".", " ", _jsx("button", { className: "linkish", onClick: () => { bd.update(undo.id, { deleted: false }); setUndo(null); }, children: "Undo" }), _jsx("button", { className: "linkish", onClick: () => setUndo(null), children: "Dismiss" })] })), bd.error && _jsxs("div", { className: "banner error", children: ["Couldn't save to the shared board: ", bd.error] }), !bd.loaded ? (_jsx("p", { className: "muted", children: "Loading\u2026" })) : (_jsxs("div", { className: "bd-board", children: [renderCol("dump", _jsx("h3", { children: "Braindump" }), _jsxs("span", { className: "muted", children: [(columns.dump ?? []).filter((x) => !x.note.done).length, " to plan"] })), days.map((d) => renderCol(d, _jsx("h3", { children: dayName(d) }), _jsxs("span", { className: "muted", children: [shortDate(d), d === today && " · today"] })))] }))] }))] }));
}
function Sticky({ note, carried, days, dragging, onDragStart, onDragEnd, bd, onDelete, onTick, }) {
    const [editing, setEditing] = useState(false);
    const [text, setText] = useState(note.text);
    const [picking, setPicking] = useState(false);
    const finish = () => {
        setEditing(false);
        const t = text.trim();
        if (!t)
            setText(note.text);
        else if (t !== note.text) {
            // A reworded note gets a fresh guess, unless you'd picked its colour yourself.
            const area = note.areaBy === "me" ? note.area : guessArea(t, bd.brain).area;
            bd.update(note.id, { text: t, area });
        }
    };
    const tilt = (parseInt(note.id.slice(-2), 16) % 5) - 2;
    const col = note.day && days.includes(note.day) ? note.day : "dump";
    return (_jsxs("article", { "data-note": note.id, className: `sticky a-${note.area}${note.done ? " done" : ""}${dragging ? " dragging" : ""}`, style: { "--tilt": `${tilt * 0.6}deg` }, draggable: !editing, onDragStart: onDragStart, onDragEnd: onDragEnd, children: [editing ? (_jsx("textarea", { autoFocus: true, value: text, onChange: (e) => setText(e.target.value), onBlur: finish, onKeyDown: (e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        finish();
                    }
                    if (e.key === "Escape") {
                        setText(note.text);
                        setEditing(false);
                    }
                } })) : (_jsx("p", { className: "sticky-text", onClick: () => setEditing(true), title: "Click to edit", children: note.text })), note.done && (_jsxs("div", { className: "sticky-next", children: [_jsx("span", { children: "Done! What next?" }), _jsx("button", { onClick: () => bd.reuse(note.id), title: "Back to the braindump pile, to plan again for another week", children: "\u21A9 Use again" }), _jsx("button", { onClick: () => bd.clear(note.id), title: "Take it off the board. It stays on your done list.", children: "Clear" })] })), carried && note.day && _jsxs("div", { className: "sticky-carried", children: ["Carried over from ", dayName(note.day).slice(0, 3), " ", shortDate(note.day)] }), _jsxs("footer", { children: [_jsxs("button", { className: "sticky-area", onClick: () => setPicking((p) => !p), title: note.areaBy === "brain" ? "Coloured by the brain. Click to change." : "Click to change", children: [AREAS.find((a) => a.id === note.area)?.short, note.areaBy === "brain" && _jsx("span", { "aria-hidden": "true", children: " \u2726" })] }), _jsx("span", { className: "spacer" }), _jsxs("select", { className: "sticky-move", "aria-label": "Move to", value: col, onChange: (e) => bd.save(placeNote(bd.notes, note.id, e.target.value, 999)), children: [_jsx("option", { value: "dump", children: "Braindump" }), days.map((d) => (_jsx("option", { value: d, children: dayName(d) }, d)))] }), _jsx("button", { className: "sticky-btn", "aria-label": note.done ? "Mark not done" : "Mark done", title: note.done ? "Not done" : "Done", onClick: () => onTick(note), children: note.done ? "↺" : "✓" }), _jsx("button", { className: "sticky-btn", "aria-label": "Delete note", title: "Delete", onClick: () => onDelete(note), children: "\u00D7" })] }), picking && (_jsx("div", { className: "sticky-picker", children: AREAS.map((a) => (_jsx("button", { className: `area-chip a-${a.id}`, "aria-pressed": a.id === note.area, onClick: () => {
                        bd.setArea(note.id, a.id);
                        setPicking(false);
                    }, children: a.short }, a.id))) }))] }));
}
