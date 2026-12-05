import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { shortDate } from "../lib/dates";
const at = (s) => Date.parse(`${s.date}T${s.time || "12:00"}:00+02:00`);
/**
 * Posts that use a song saved on Instagram can't be posted by the app, so
 * when one is due (from 2 hours before until it's marked posted) this asks
 * whoever has the app open to post it and add the song.
 */
export function dueByHand(slots, now = Date.now()) {
    return slots.filter((s) => s.music === "instagram" && ["approved", "scheduled"].includes(s.status) && at(s) - now < 2 * 3600_000 && now - at(s) < 3 * 86_400_000);
}
export function HandPostReminders({ slots, onOpen }) {
    const [now, setNow] = useState(Date.now());
    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 60_000);
        return () => clearInterval(id);
    }, []);
    const due = dueByHand(slots, now);
    if (!due.length)
        return null;
    return (_jsx("div", { className: "banner warn", role: "alert", children: due.map((s) => (_jsxs("div", { children: [_jsxs("b", { children: ["Post by hand ", at(s) > now ? `at ${s.time}` : `(was due ${shortDate(s.date)} ${s.time})`, ":"] }), " ", s.title, ".", " ", s.song ? _jsxs(_Fragment, { children: ["Open Instagram, post it and add the song ", _jsx("b", { children: s.song.title }), "."] }) : "Open Instagram and post it with a song.", " ", _jsx("button", { type: "button", className: "btn small", onClick: () => onOpen(s), children: "Open the post" })] }, s.id))) }));
}
