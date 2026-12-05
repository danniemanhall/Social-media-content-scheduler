import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { FORMAT_LABEL } from "../lib/brand";
import { defaultBriefMonth, monthRange, shiftMonth } from "../lib/brief";
import { dayName, monthName, shortDate, todayISO } from "../lib/dates";
/**
 * The month brief for the content creator: pick a month, add a note to any
 * post, then copy the read-only link for her (or print it to PDF). The
 * preview on the right is the exact page she sees.
 */
export function BriefScreen({ cal, store }) {
    const [month, setMonth] = useState(() => defaultBriefMonth(todayISO()));
    const [link, setLink] = useState(null);
    const [linkError, setLinkError] = useState(null);
    const [copied, setCopied] = useState(false);
    const [confirmReset, setConfirmReset] = useState(false);
    const [version, setVersion] = useState(0);
    const frame = useRef(null);
    const { from, to } = monthRange(month);
    useEffect(() => {
        void cal.ensureRange(from, to);
    }, [from, to, cal.ensureRange]);
    useEffect(() => {
        if (store.mode !== "shared")
            return;
        fetch("/api/brief-link")
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
            .then(setLink)
            .catch((e) => setLinkError(`Couldn't get the share link (${e instanceof Error ? e.message : e}).`));
    }, [store.mode]);
    const posts = useMemo(() => cal.slots.filter((s) => s.date >= from && s.date <= to && (s.ideaId || s.title.trim())), [cal.slots, from, to]);
    const open = cal.slots.filter((s) => s.date >= from && s.date <= to).length - posts.length;
    const url = link ? `${location.origin}/brief/${link.token}?m=${month}` : "";
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
        catch {
            window.prompt("Copy this link:", url);
        }
    };
    const reset = async () => {
        setConfirmReset(false);
        const r = await fetch("/api/brief-link/reset", { method: "POST" });
        if (r.ok) {
            setLink((await r.json()));
            setVersion((v) => v + 1);
        }
        else
            setLinkError(`Couldn't make a new link (${r.status}).`);
    };
    const saveNote = async (s, note) => {
        const briefNote = note.trim() || undefined;
        if ((s.briefNote ?? undefined) === briefNote)
            return;
        await cal.update({ ...s, briefNote });
        setVersion((v) => v + 1);
    };
    const fit = () => {
        const doc = frame.current?.contentDocument;
        if (frame.current && doc?.body)
            frame.current.style.height = `${doc.documentElement.scrollHeight + 4}px`;
    };
    return (_jsxs("div", { children: [_jsxs("div", { className: "cal-toolbar", children: [_jsxs("h2", { style: { minWidth: 220 }, children: ["Brief for ", monthName(`${month}-01`)] }), _jsx("button", { className: "btn small", onClick: () => setMonth(shiftMonth(month, -1)), "aria-label": "Previous month", children: "\u2039" }), _jsx("button", { className: "btn small", onClick: () => setMonth(shiftMonth(month, 1)), "aria-label": "Next month", children: "\u203A" }), _jsx("span", { className: "spacer" }), link && (_jsxs(_Fragment, { children: [_jsx("button", { className: "btn primary", onClick: () => void copy(), children: copied ? "Link copied" : "Copy link for your creator" }), _jsx("a", { className: "btn", href: url, target: "_blank", rel: "noopener", children: "Open to print or save PDF" })] }))] }), _jsx("p", { style: { color: "var(--muted)", fontSize: 13, marginTop: -6, maxWidth: 720 }, children: "Your content creator sees one simple card per planned post (what to shoot, the photos to use, the Canva size and the caption) and a shoot list grouped by photo session. She can only view it, and it always shows the latest plan, so you never need to send it twice." }), store.mode !== "shared" && _jsx("div", { className: "banner warn", children: "The share link needs the shared calendar. Open the live site to share a brief." }), linkError && _jsx("div", { className: "banner error", children: linkError }), _jsxs("div", { className: "brief-layout", children: [_jsxs("section", { className: "brief-notes", children: [_jsx("h3", { children: "Notes for her" }), _jsx("p", { className: "hint", children: "Anything she needs from you that isn't in the plan: a prop, a colour, who to shoot with. Saved when you click away." }), posts.length === 0 && _jsx("p", { className: "hint", children: "Nothing planned in this month yet." }), posts.map((s) => (_jsxs("label", { className: "brief-note", children: [_jsxs("span", { children: [_jsxs("b", { children: [dayName(s.date), " ", shortDate(s.date)] }), " \u00B7 ", FORMAT_LABEL[s.format], " \u00B7 ", s.title] }), _jsx("textarea", { defaultValue: s.briefNote ?? "", placeholder: "Optional note", rows: 2, onBlur: (e) => void saveNote(s, e.target.value) }, `${s.id}-${s.briefNote ?? ""}`)] }, s.id))), open > 0 && _jsxs("p", { className: "hint", children: [open, " open ", open === 1 ? "slot isn't" : "slots aren't", " planned yet, so ", open === 1 ? "it's" : "they're", " not on the brief."] }), link && (_jsx("div", { className: "brief-reset", children: confirmReset ? (_jsxs(_Fragment, { children: [_jsx("p", { className: "hint", children: "The old link stops working straight away. You'll need to send her the new one." }), _jsx("button", { className: "btn small danger", onClick: () => void reset(), children: "Yes, make a new link" }), " ", _jsx("button", { className: "btn small ghost", onClick: () => setConfirmReset(false), children: "Keep this link" })] })) : (_jsx("button", { className: "btn small ghost", onClick: () => setConfirmReset(true), children: "Make a new link (stops the old one)" })) }))] }), _jsx("section", { className: "brief-preview", children: link ? (_jsx("iframe", { ref: frame, title: "What your creator sees", src: `/brief/${link.token}?m=${month}&embed=1`, onLoad: fit }, `${link.token}-${month}-${version}`)) : (_jsx("p", { className: "hint", children: store.mode === "shared" ? "Loading the preview…" : "The preview shows on the live site." })) })] })] }));
}
