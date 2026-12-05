import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { autoStoryboard, cleanStoryboard, isImage, isVideo, totalSeconds } from "../lib/reel";
import { Thumb } from "./Thumb";
const fmtS = (n) => `${Math.round(n * 10) / 10} s`;
/**
 * Turns a reel slot's clips and photos into a finished 9:16 reel: a storyboard
 * you can read and change, then a render in this browser.
 */
export function ReelEditor({ slot, save }) {
    const media = useMemo(() => slot.media.filter((m) => isVideo(m) || isImage(m)), [slot.media]);
    const sb = useMemo(() => (slot.storyboard ? cleanStoryboard(slot.storyboard, media) : null), [slot.storyboard, media]);
    const [progress, setProgress] = useState(null);
    const [error, setError] = useState(null);
    const [result, setResult] = useState(null);
    const [music, setMusic] = useState(null);
    const [saving, setSaving] = useState(false);
    const musicInput = useRef(null);
    useEffect(() => () => { if (result)
        URL.revokeObjectURL(result.url); }, [result]);
    const byId = useMemo(() => Object.fromEntries(media.map((m) => [m.id, m])), [media]);
    const setSb = (next) => save({ storyboard: next });
    const setShot = (i, patch) => sb && setSb({ ...sb, by: "person", shots: sb.shots.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
    const moveShot = (i, d) => {
        if (!sb)
            return;
        const shots = [...sb.shots];
        const j = i + d;
        if (j < 0 || j >= shots.length)
            return;
        [shots[i], shots[j]] = [shots[j], shots[i]];
        setSb({ ...sb, by: "person", shots });
    };
    if (!media.length) {
        return _jsx("p", { className: "hint-text", children: "Add clips or photos above, then build the reel here." });
    }
    const makeAuto = () => save({ storyboard: autoStoryboard(media, slot.title) });
    const unused = sb ? media.filter((m) => !sb.shots.some((s) => s.mediaId === m.id)) : [];
    const wantsMusic = slot.music === "royalty-free";
    const render = async () => {
        if (!sb)
            return;
        setError(null);
        setResult(null);
        try {
            const { renderReel } = await import("../lib/render");
            let track = wantsMusic ? music : null;
            let credit;
            if (wantsMusic && !track && slot.song?.source === "library" && slot.song.driveId) {
                const { downloadFile } = await import("../lib/drive");
                track = await downloadFile(slot.song.driveId);
                credit = slot.song.credit;
            }
            const out = await renderReel(sb, media, track, setProgress, credit);
            setResult({ url: URL.createObjectURL(out.video), blob: out.video, seconds: out.seconds });
            if (slot.status === "idea" || slot.status === "media")
                save({ status: "editing" });
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setProgress(null);
        }
    };
    const fileName = `${slot.date} ${slot.title}`.replace(/[^\w\- ]+/g, "").trim() + ".mp4";
    const saveToDrive = async () => {
        if (!result)
            return;
        setSaving(true);
        setError(null);
        try {
            const { saveReel } = await import("../lib/drive");
            const saved = await saveReel(fileName, result.blob);
            save({
                render: { at: new Date().toISOString(), seconds: result.seconds, name: fileName, driveId: saved.id, link: saved.link },
                status: slot.status === "editing" || slot.status === "media" || slot.status === "idea" ? "review" : slot.status,
            });
        }
        catch (e) {
            setError(`Couldn't save to Drive: ${e instanceof Error ? e.message : e}`);
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsxs("div", { className: "reel-editor", children: [!sb ? (_jsxs("div", { className: "row", style: { alignItems: "center" }, children: [_jsx("button", { className: "btn primary", type: "button", onClick: makeAuto, children: "Build a storyboard" }), _jsx("span", { className: "hint-text", children: "Or tick \"Ask Claude\" below and Claude will plan the cut on its next run." })] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "sb-head", children: [_jsxs("span", { children: [sb.shots.length, " shots \u00B7 ", fmtS(totalSeconds(sb)), sb.by === "claude" ? " · planned by Claude" : ""] }), _jsx("span", { className: "spacer" }), _jsx("button", { className: "btn small ghost", type: "button", onClick: makeAuto, children: "Start again" })] }), _jsx("ol", { className: "storyboard", children: sb.shots.map((s, i) => {
                            const m = byId[s.mediaId];
                            if (!m)
                                return null;
                            const video = isVideo(m);
                            return (_jsxs("li", { className: "shot", children: [_jsx(Thumb, { media: m, className: "thumb mthumb" }), _jsxs("div", { className: "shot-body", children: [_jsxs("div", { className: "shot-name", title: m.name, children: [i + 1, ". ", m.name] }), _jsxs("div", { className: "shot-fields", children: [video && (_jsxs("label", { children: ["From ", _jsx("input", { type: "number", min: 0, step: 0.5, value: s.start, onChange: (e) => setShot(i, { start: Number(e.target.value) }) }), " s"] })), _jsxs("label", { children: ["Length ", _jsx("input", { type: "number", min: 0.5, max: 15, step: 0.5, value: s.duration, onChange: (e) => setShot(i, { duration: Number(e.target.value) }) }), " s"] }), video && (_jsxs("label", { children: ["Speed ", _jsxs("select", { value: s.speed, onChange: (e) => setShot(i, { speed: Number(e.target.value) }), children: [_jsx("option", { value: 1, children: "Normal" }), _jsx("option", { value: 0.75, children: "Slow" }), _jsx("option", { value: 0.5, children: "Slower" }), _jsx("option", { value: 1.5, children: "Faster" })] })] }))] }), _jsx("input", { type: "text", className: "shot-text", placeholder: "Words on screen (optional)", value: s.text ?? "", maxLength: 60, onChange: (e) => setShot(i, { text: e.target.value }) })] }), _jsxs("div", { className: "shot-tools", children: [_jsx("button", { type: "button", className: "btn small ghost", "aria-label": "Move up", onClick: () => moveShot(i, -1), disabled: i === 0, children: "\u2191" }), _jsx("button", { type: "button", className: "btn small ghost", "aria-label": "Move down", onClick: () => moveShot(i, 1), disabled: i === sb.shots.length - 1, children: "\u2193" }), _jsx("button", { type: "button", className: "btn small ghost", "aria-label": "Remove shot", onClick: () => setSb({ ...sb, by: "person", shots: sb.shots.filter((_, j) => j !== i) }), children: "\u2715" })] })] }, `${s.mediaId}-${i}`));
                        }) }), unused.length > 0 && (_jsxs("div", { className: "hint-text", children: ["Not in the cut:", " ", unused.map((m) => (_jsxs("button", { type: "button", className: "btn small", style: { margin: "2px 4px 2px 0" }, onClick: () => setSb({ ...sb, by: "person", shots: [...sb.shots, { mediaId: m.id, start: 0, duration: 2.5, speed: 1 }] }), children: ["+ ", m.name] }, m.id)))] })), _jsxs("div", { className: "row", children: [_jsxs("label", { className: "toggle", children: [_jsx("input", { type: "checkbox", checked: sb.endCard, onChange: (e) => setSb({ ...sb, by: "person", endCard: e.target.checked }) }), " Roopip end card"] }), _jsxs("label", { className: "toggle", children: [_jsx("input", { type: "checkbox", checked: sb.grade === "warm", onChange: (e) => setSb({ ...sb, by: "person", grade: e.target.checked ? "warm" : "natural" }) }), " Warm colour grade"] })] }), wantsMusic && (_jsxs("div", { className: "hint-text", children: ["Music: ", music ? _jsx("b", { children: music.name }) : slot.song?.source === "library" ? _jsx("b", { children: slot.song.title }) : "none chosen, so the reel will be silent", ".", " ", _jsx("button", { type: "button", className: "btn small", onClick: () => musicInput.current?.click(), children: music ? "Change" : "Choose a track" }), " ", "Use a track cleared for commercial use, such as one from Pixabay Music.", _jsx("input", { ref: musicInput, type: "file", accept: "audio/*", hidden: true, onChange: (e) => setMusic(e.target.files?.[0] ?? null) })] })), slot.music === "instagram" && _jsx("div", { className: "hint-text", children: "Exports silent. Add a trending sound in Instagram when you post it by hand." }), _jsxs("div", { className: "row", style: { alignItems: "center" }, children: [_jsx("button", { className: "btn primary", type: "button", onClick: render, disabled: !!progress || !sb.shots.length, children: result ? "Render again" : "Render reel" }), progress && (_jsxs("div", { className: "progress", role: "progressbar", "aria-valuenow": Math.round(progress.value * 100), children: [_jsx("div", { style: { width: `${Math.round(progress.value * 100)}%` } }), _jsx("span", { children: progress.label })] }))] }), !progress && !result && _jsx("div", { className: "hint-text", children: "Rendering happens in this browser. A laptop works best; a 20-second reel takes a minute or two." })] })), error && _jsx("div", { className: "error-text", children: error }), result && (_jsxs("div", { className: "reel-result", children: [_jsx("video", { src: result.url, controls: true, playsInline: true }), _jsxs("div", { className: "actions", style: { border: 0, marginTop: 8, paddingTop: 0 }, children: [_jsx("a", { className: "btn", href: result.url, download: fileName, children: "Download" }), _jsx("button", { className: "btn primary", type: "button", onClick: saveToDrive, disabled: saving, children: saving ? "Saving…" : "Save to Drive and send for approval" })] })] })), slot.render && !result && (_jsxs("div", { className: "hint-text", children: ["Last render: ", _jsx("a", { href: slot.render.link, target: "_blank", rel: "noopener", children: slot.render.name }), " (", fmtS(slot.render.seconds), "), saved ", new Date(slot.render.at).toLocaleDateString("en-ZA", { day: "numeric", month: "short" }), "."] }))] }));
}
