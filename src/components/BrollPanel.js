import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { BROLL_MOVES, BROLL_SECONDS, brollName } from "../lib/broll";
import { Thumb } from "./Thumb";
const ALL = Object.keys(BROLL_MOVES);
/**
 * Makes short B-roll clips from one photo and adds them to the post. The clips
 * only move the framing, like someone filming the scene by hand; the photo's
 * light and colours are untouched.
 */
export function BrollPanel({ slot, photo, save, onClose }) {
    const wide = !!photo.width && !!photo.height && photo.width / photo.height > 1.1;
    const [moves, setMoves] = useState(wide ? ["push", "pan", "detail"] : ["push", "pull", "detail"]);
    const [progress, setProgress] = useState(null);
    const [error, setError] = useState(null);
    const [done, setDone] = useState(0);
    const toggle = (m) => setMoves((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : ALL.filter((x) => x === m || cur.includes(x))));
    const make = async () => {
        setError(null);
        setDone(0);
        try {
            const { renderBroll } = await import("../lib/render");
            const clips = await renderBroll(photo, moves, setProgress);
            setProgress({ value: 1, label: "Saving the clips to Drive…" });
            const { BROLL_FOLDER, connectDrive, saveToAppFolder } = await import("../lib/drive");
            await connectDrive();
            const added = [];
            for (const c of clips) {
                const { isFolder: _f, ...ref } = await saveToAppFolder(BROLL_FOLDER, brollName(photo.name, c.move), c.video, "video/mp4");
                added.push({ ...ref, width: ref.width ?? 1080, height: ref.height ?? 1920, durationSec: ref.durationSec ?? BROLL_SECONDS });
            }
            save({ media: [...slot.media, ...added] });
            setDone(added.length);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setProgress(null);
        }
    };
    return (_jsxs("div", { className: "broll", role: "group", "aria-label": "Make B-roll from a photo", children: [_jsxs("div", { className: "broll-head", children: [_jsx(Thumb, { media: photo, className: "mthumb broll-thumb" }), _jsxs("div", { style: { flex: 1 }, children: [_jsxs("b", { children: ["Create video from ", photo.name.replace(/\.[a-z0-9]+$/i, "")] }), _jsxs("div", { className: "hint", children: [BROLL_SECONDS, "-second vertical clips that move through the photo like someone filming it by hand. Nothing is added or relit: same photo, same light, just a slow, natural camera move."] })] }), _jsx("button", { className: "btn ghost small", type: "button", onClick: onClose, "aria-label": "Close B-roll", children: "\u2715" })] }), _jsx("div", { className: "broll-moves", children: ALL.map((m) => (_jsxs("label", { className: "toggle", title: BROLL_MOVES[m].hint, children: [_jsx("input", { type: "checkbox", checked: moves.includes(m), onChange: () => toggle(m), disabled: !!progress }), _jsxs("span", { children: [BROLL_MOVES[m].label, _jsxs("span", { className: "hint", children: [" \u00B7 ", BROLL_MOVES[m].hint] })] })] }, m))) }), _jsxs("div", { className: "row", style: { alignItems: "center" }, children: [_jsxs("button", { className: "btn primary small", type: "button", style: { flex: "none" }, onClick: make, disabled: !!progress || !moves.length, children: ["Make ", moves.length, " ", moves.length === 1 ? "clip" : "clips"] }), progress && (_jsxs("div", { className: "progress", role: "progressbar", "aria-valuenow": Math.round(progress.value * 100), children: [_jsx("div", { style: { width: `${Math.round(progress.value * 100)}%` } }), _jsx("span", { children: progress.label })] }))] }), !progress && !done && !error && _jsx("div", { className: "hint", children: "Made in this browser, about a minute a clip on a laptop. Saved to the \"Roopip B-roll\" folder in Drive and added to this post." }), done > 0 && _jsxs("div", { className: "ok", children: ["Added ", done, " ", done === 1 ? "clip" : "clips", " to this post. Use them in the reel editor or as story frames."] }), error && _jsx("div", { className: "bad", children: error })] }));
}
