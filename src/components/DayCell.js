import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Tile } from "./Tile";
import { dayName, shortDate, todayISO } from "../lib/dates";
export function DayCell({ date, slots, onOpen, onMove, onAdd, other, events, deadlines, onEvent }) {
    const [over, setOver] = useState(false);
    const [adding, setAdding] = useState(false);
    const today = todayISO();
    const cls = ["day", date === today && "today", date < today && "past", over && "drop", other && "other"].filter(Boolean).join(" ");
    const onDrop = (e) => {
        e.preventDefault();
        setOver(false);
        const id = e.dataTransfer.getData("text/slot-id");
        if (id && onMove)
            onMove(id, date);
    };
    return (_jsxs("div", { className: cls, onDragOver: onMove ? (e) => { e.preventDefault(); setOver(true); } : undefined, onDragLeave: () => setOver(false), onDrop: onMove ? onDrop : undefined, children: [_jsxs("div", { className: "day-head", children: [_jsxs("span", { children: [_jsx("b", { children: dayName(date) }), " ", shortDate(date)] }), onAdd && (_jsx("button", { type: "button", className: "add", onClick: () => setAdding((a) => !a), "aria-label": `Add a post on ${shortDate(date)}`, children: "+" }))] }), events?.map((e) => (_jsx("button", { type: "button", className: `day-ev ev-${e.kind}`, onClick: () => onEvent?.(e), title: e.notes ?? e.title, children: e.title }, e.id))), deadlines?.map((e) => (_jsxs("div", { className: "day-deadline", title: e.notes, children: ["\u2691 Submit ", e.title, " deal today"] }, `d-${e.id}`))), adding && onAdd && (_jsx("div", { className: "add-menu", children: ["reel", "post", "carousel", "story"].map((f) => (_jsx("button", { type: "button", className: "btn small", onClick: () => { setAdding(false); onAdd(date, f); }, children: f }, f))) })), slots.map((s) => (_jsx(Tile, { slot: s, onOpen: onOpen, draggable: !!onMove }, s.id)))] }));
}
