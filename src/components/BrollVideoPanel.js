import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { lastUsedMap, pickBrollPhotos } from "../lib/brandFit";
import { BROLL_MOVES, BROLL_VIDEO_PHOTOS, BROLL_VIDEO_SHOT, brollPlan, brollVideoName } from "../lib/broll";
import { Thumb } from "./Thumb";
const strip = (m) => {
    const { path: _p, ...ref } = m;
    return ref;
};
/**
 * One click: picks the lifestyle photos that best fit the post's idea and
 * films each with a slow handheld-style move, joined into one vertical video.
 * Any photo can be swapped out before making it.
 */
export function BrollVideoPanel({ slot, all, lib, save, onClose }) {
    const ranked = useMemo(() => (lib.index ? pickBrollPhotos(slot, lib.index.items, lib.looks, lastUsedMap(all, slot.id), slot.date, lib.tags, 30) : []), 
    // Pick once when the panel opens, so the choice doesn't shift while it's being made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lib.index]);
    const [skipped, setSkipped] = useState([]);
    const [count, setCount] = useState(BROLL_VIDEO_PHOTOS);
    const [progress, setProgress] = useState(null);
    const [error, setError] = useState(null);
    const [done, setDone] = useState(false);
    const chosen = ranked.filter((s) => !skipped.includes(s.media.id)).slice(0, count);
    const plan = brollPlan(chosen.map((s) => s.media));
    const seconds = Math.round(plan.length * BROLL_VIDEO_SHOT);
    const make = async () => {
        setError(null);
        setDone(false);
        try {
            const { renderBrollVideo } = await import("../lib/render");
            const video = await renderBrollVideo(plan.map((p) => ({ photo: strip(p.photo), move: p.move })), setProgress);
            setProgress({ value: 1, label: "Saving the video to Drive…" });
            const { BROLL_FOLDER, connectDrive, saveToAppFolder } = await import("../lib/drive");
            await connectDrive();
            const { isFolder: _f, ...ref } = await saveToAppFolder(BROLL_FOLDER, brollVideoName(slot.title), video, "video/mp4");
            save({ media: [...slot.media, { ...ref, width: ref.width ?? 1080, height: ref.height ?? 1920, durationSec: ref.durationSec ?? seconds }] });
            setDone(true);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setProgress(null);
        }
    };
    return (_jsxs("div", { className: "broll", role: "group", "aria-label": "Make a B-roll video for this post", children: [_jsxs("div", { className: "broll-head", children: [_jsxs("div", { style: { flex: 1 }, children: [_jsx("b", { children: "B-roll video for this post" }), _jsx("div", { className: "hint", children: "The lifestyle photos that best fit the idea, each filmed with a slow handheld-style move and cut together. Nothing added or relit. Swap out any photo that doesn't feel right." })] }), _jsx("button", { className: "btn ghost small", type: "button", onClick: onClose, "aria-label": "Close B-roll video", children: "\u2715" })] }), !lib.index ? (_jsx("div", { className: "hint", children: "Scan the media folders on the Media tab first." })) : !chosen.length ? (_jsx("div", { className: "hint warnText", children: "No lifestyle photos found in the media folders. Add a folder of photos taken in real rooms on the Media tab." })) : (_jsxs(_Fragment, { children: [_jsx("div", { className: "bv-shots", children: plan.map(({ photo, move }, i) => {
                            const s = chosen[i];
                            return (_jsxs("div", { className: "bv-shot", children: [_jsx(Thumb, { media: photo, className: "mthumb" }), _jsxs("div", { className: "hint", children: [i + 1, ". ", BROLL_MOVES[move].label] }), s.text && _jsx("div", { className: "seen", title: "What Claude saw in this picture", children: s.text }), _jsx("button", { type: "button", className: "btn ghost small", disabled: !!progress, onClick: () => setSkipped((k) => [...k, photo.id]), title: "Use the next best photo instead", children: "Swap" })] }, photo.id));
                        }) }), _jsxs("div", { className: "row", style: { alignItems: "center", gap: 10 }, children: [_jsxs("label", { className: "hint", style: { display: "flex", gap: 6, alignItems: "center" }, children: ["Shots", _jsx("select", { value: count, onChange: (e) => setCount(Number(e.target.value)), disabled: !!progress, children: [3, 4, 5, 6, 7, 8].map((n) => (_jsxs("option", { value: n, children: [n, " (", Math.round(n * BROLL_VIDEO_SHOT), "s)"] }, n))) })] }), _jsxs("button", { className: "btn primary small", type: "button", style: { flex: "none" }, onClick: make, disabled: !!progress || !plan.length, children: ["Make ", seconds, "-second video"] }), progress && (_jsxs("div", { className: "progress", role: "progressbar", "aria-valuenow": Math.round(progress.value * 100), children: [_jsx("div", { style: { width: `${Math.round(progress.value * 100)}%` } }), _jsx("span", { children: progress.label })] }))] }), chosen.length < count && _jsxs("div", { className: "hint", children: ["Only ", chosen.length, " lifestyle photos fit this idea."] }), !progress && !done && !error && _jsx("div", { className: "hint", children: "Made in this browser, roughly 30 seconds a shot on a laptop. Saved to the \"Roopip B-roll\" folder in Drive and added to this post." }), done && _jsx("div", { className: "ok", children: "Added the video to this post. It's silent, so add music in the reel editor or when posting." }), error && _jsx("div", { className: "bad", children: error })] }))] }));
}
