import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { brandFit, FIT_OK, FIT_WARN, gridClash, lastUsedMap, SCENE_LABEL, sceneForSlot, suggestMedia } from "../lib/brandFit";
import { useDriveConnected } from "../lib/useDrive";
import { kindOf } from "./Tile";
import { Thumb } from "./Thumb";
/** Grid posts either side of this one (by date), for the "out of step" check. */
function gridNeighbours(slot, all) {
    const grid = all
        .filter((s) => kindOf(s) === "grid" && s.id !== slot.id && s.media.length)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const key = slot.date + slot.time;
    const before = grid.filter((s) => s.date + s.time < key).slice(-3);
    const after = grid.filter((s) => s.date + s.time >= key).slice(0, 3);
    return [...before, ...after];
}
/** A small brand-fit badge and the reasons behind it, for one file on a post. */
export function FitNote({ media, slot, all, lib }) {
    const [look, setLook] = useState(lib.looks[media.id]);
    useEffect(() => {
        let live = true;
        if (lib.looks[media.id])
            setLook(lib.looks[media.id]);
        else
            void lib.lookFor(media).then((l) => live && setLook(l));
        return () => {
            live = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [media.id, lib.looks[media.id]]);
    const neighbourLooks = useMemo(() => {
        if (kindOf(slot) !== "grid")
            return [];
        return gridNeighbours(slot, all)
            .map((s) => lib.looks[s.media[0].id])
            .filter((l) => !!l);
    }, [slot, all, lib.looks]);
    if (look === undefined)
        return _jsx("div", { style: { color: "var(--muted)" }, children: "Checking brand fit\u2026" });
    if (look === null)
        return (_jsx("div", { style: { color: "var(--muted)" }, title: "Connect Google Drive on the Media tab so the app can read this file's colours.", children: "Brand fit not checked yet" }));
    const fit = brandFit(look);
    const clash = media.mimeType.startsWith("image/") ? gridClash(look, neighbourLooks) : [];
    const ok = fit.score >= FIT_OK && !clash.length;
    const reasons = [...fit.reasons, ...clash];
    return (_jsxs("div", { className: ok ? "ok" : fit.score >= FIT_WARN ? "warnText" : "bad", title: ok ? reasons.join(" ") : "How well the colours and light match Roopip's palette and photo style", children: [ok ? "✓ On brand" : "⚠ Brand check", !ok && reasons.length > 0 && (_jsx("ul", { className: "fit-reasons", children: reasons.map((r) => (_jsx("li", { children: r }, r))) }))] }));
}
/** Best-matching photos and clips from the media folders, one click to add. */
export function SuggestedMedia({ slot, all, lib, onAdd, onVideo, }) {
    const [showAll, setShowAll] = useState(false);
    const connected = useDriveConnected();
    const suggestions = useMemo(() => {
        if (!lib.index?.items.length)
            return [];
        return suggestMedia(slot, lib.index.items, lib.looks, lastUsedMap(all, slot.id), slot.date, 12, lib.tags);
    }, [slot, all, lib.index, lib.looks, lib.tags]);
    if (!lib.index) {
        return (_jsxs("div", { className: "hint", style: { marginTop: 8 }, children: ["Suggestions appear once the media folders have been scanned. Open the ", _jsx("b", { children: "Media" }), " tab, connect Google Drive and click ", _jsx("b", { children: "Scan folders" }), "."] }));
    }
    if (!suggestions.length)
        return null;
    const wanted = sceneForSlot(slot);
    const FIRST = 6;
    const shown = showAll ? suggestions : suggestions.slice(0, FIRST);
    return (_jsxs("div", { className: "suggest", children: [_jsx("div", { className: "label", style: { marginTop: 10 }, children: "Suggested for this post" }), wanted &&
                (suggestions.some((s) => s.scene === wanted) ? (_jsxs("div", { className: "hint", children: ["The idea calls for a ", SCENE_LABEL[wanted], ", so those come first."] })) : (_jsxs("div", { className: "hint warnText", children: ["The idea calls for a ", SCENE_LABEL[wanted], ", but none of the photos in the media folders look like one", lib.progress ? " yet (still checking the photos)" : "", ". These are the closest matches. Add a folder of ", wanted === "lifestyle" ? "styled photos taken in real rooms" : `${SCENE_LABEL[wanted]}s`, " on the Media tab to get better suggestions."] }))), !connected && (_jsx("div", { className: "hint", children: "Connect Google Drive on the Media tab to see these photos." })), lib.untagged > 0 && (_jsxs("div", { className: "hint", children: ["Claude has looked at ", lib.index.items.length - lib.untagged, " of ", lib.index.items.length, " photos and videos so far. The rest are matched on their names and colours until Claude has seen them; Claude looks at new ones on each run (about 7 AM, 12 PM and 8 PM)."] })), _jsx("div", { className: "suggest-row", children: shown.map((s) => {
                    const fitOk = s.fit && s.fit.score >= FIT_OK;
                    const reasons = s.fit?.reasons ?? [];
                    return (_jsxs("div", { className: "suggest-item", children: [_jsx("a", { href: s.media.link, target: "_blank", rel: "noopener noreferrer", title: "Open in Drive", children: _jsx(Thumb, { media: s.media, className: "img" }) }), _jsx("div", { className: "name", title: `${s.media.path ?? ""}/${s.media.name}`, children: s.media.name.replace(/\.[a-z0-9]+$/i, "") }), s.text && _jsx("div", { className: "seen", title: "What Claude saw in this picture", children: s.text }), _jsx("div", { className: "why", children: s.why.join(" · ") }), s.fit && (_jsx("div", { className: fitOk ? "ok" : s.fit.score >= FIT_WARN ? "warnText" : "bad", title: reasons.join(" "), children: fitOk ? "✓ On brand" : `⚠ ${reasons[0] ?? "Check against the brand"}` })), _jsx("button", { type: "button", className: "btn small", onClick: () => onAdd(s.media), children: "Add to post" }), onVideo && s.media.mimeType.startsWith("image/") && (_jsx("button", { type: "button", className: "btn small video-btn", onClick: () => onVideo(s.media), children: "\uD83C\uDFAC Create video" }))] }, s.media.id));
                }) }), suggestions.length > FIRST && (_jsx("button", { type: "button", className: "btn small", onClick: () => setShowAll((v) => !v), "aria-expanded": showAll, children: showAll ? "Show fewer" : `Show ${suggestions.length - FIRST} more suggestions` }))] }));
}
