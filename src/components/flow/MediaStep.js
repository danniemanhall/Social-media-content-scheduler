import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useRef, useState } from "react";
import { lastUsedMap, suggestMedia } from "../../lib/brandFit";
import { brollPlan, BROLL_VIDEO_SHOT, brollVideoName } from "../../lib/broll";
import { addLocalFile } from "../../lib/localMedia";
import { isImage, isVideo } from "../../lib/reel";
import { FitNote } from "../MediaSuggestions";
import { MediaPicker } from "../MediaPicker";
import { Thumb } from "../Thumb";
import { useImageUrl, useVideoUrl } from "./useMediaUrl";
const PAGE = 8;
const strip = (m) => {
    const { path: _p, ...ref } = m;
    return ref;
};
/** Instagram's size for the post: stories and reels 9:16, grid posts 4:5. */
export function sizeOf(format) {
    return format === "story" || format === "reel" ? { w: 1080, h: 1920, label: "9:16" } : { w: 1080, h: 1350, label: "4:5" };
}
/** The ticked shots only, so suggestions look for what will actually be used. */
export function chosenShots(slot) {
    return slot.shotsChosen ? slot.shots.filter((_, i) => slot.shotsChosen.includes(i)) : slot.shots;
}
/** One chosen file, shown cropped and centred to the post's size. */
function Cropped({ media, format }) {
    const url = useImageUrl(media);
    const size = sizeOf(format);
    return (_jsxs("div", { className: "cropped", style: { aspectRatio: `${size.w} / ${size.h}`, backgroundImage: url ? `url("${url}")` : undefined }, children: [!url && _jsx("span", { className: "hint", children: media.name }), isVideo(media) && _jsx("span", { className: "thumb-play", children: "\u25B6" })] }));
}
function cropNote(m, format) {
    const size = sizeOf(format);
    if (!m.width || !m.height)
        return `Cropped and centred to ${size.label}`;
    const want = size.w / size.h;
    const r = m.width / m.height;
    if (Math.abs(r - want) / want < 0.03)
        return `Already ${size.label}, no crop needed`;
    return `${r > want ? "Sides" : "Top and bottom"} trimmed to centre it at ${size.label} (${size.w}×${size.h})`;
}
export function MediaStep({ slot, cal, lib, save, next }) {
    const [page, setPage] = useState(0);
    const [picking, setPicking] = useState(false);
    const [busy, setBusy] = useState(false);
    const fileInput = useRef(null);
    const grid = slot.format === "post" || slot.format === "carousel";
    const ranked = useMemo(() => {
        if (!lib.index?.items.length)
            return [];
        const forShots = { ...slot, shots: chosenShots(slot), media: [] };
        return suggestMedia(forShots, lib.index.items, lib.looks, lastUsedMap(cal.slots, slot.id), slot.date, 64, lib.tags);
        // Rank once per idea and shot choice, so picking a photo doesn't reshuffle the rest.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lib.index, lib.tags, slot.ideaId, slot.title, slot.shotsChosen?.join(), slot.shots.join("|")]);
    const pages = Math.max(1, Math.ceil(ranked.length / PAGE));
    const shown = ranked.slice((page % pages) * PAGE, (page % pages) * PAGE + PAGE);
    const setMedia = (media) => {
        // A grid post with more than one photo becomes a carousel, and back.
        const format = grid ? (media.length > 1 ? "carousel" : "post") : slot.format;
        save({ media, format });
    };
    const has = (id) => slot.media.some((m) => m.id === id);
    const toggle = (m) => setMedia(has(m.id) ? slot.media.filter((x) => x.id !== m.id) : [...slot.media, m]);
    const move = (i, d) => {
        const j = i + d;
        if (j < 0 || j >= slot.media.length)
            return;
        const a = [...slot.media];
        [a[i], a[j]] = [a[j], a[i]];
        setMedia(a);
    };
    const upload = async (files) => {
        setBusy(true);
        try {
            const refs = [];
            for (const f of Array.from(files))
                if (f.type.startsWith("image/") || f.type.startsWith("video/"))
                    refs.push(await addLocalFile(f));
            setMedia([...slot.media, ...refs]);
        }
        finally {
            setBusy(false);
        }
    };
    return (_jsxs("div", { className: "flow-card", children: [_jsx("h3", { children: "Suggested media" }), _jsxs("p", { className: "hint", children: ["Picked for ", chosenShots(slot).length ? `the shots you ticked` : "the idea", ". Tap to use one; ", slot.format === "story" ? "each photo is one story frame" : grid ? "more than one makes a carousel" : "photos become shots in the reel", "."] }), !lib.index ? (_jsx("p", { className: "hint", children: "Suggestions appear once the media folders have been scanned (Media tab, Scan folders)." })) : (_jsx("div", { className: "suggest-row", children: shown.map((s) => (_jsxs("button", { type: "button", className: `suggest-item pick ${has(s.media.id) ? "on" : ""}`, onClick: () => toggle(strip(s.media)), "aria-pressed": has(s.media.id), children: [_jsx(Thumb, { media: s.media, className: "img" }), _jsx("span", { className: "name", children: s.media.name.replace(/\.[a-z0-9]+$/i, "") }), s.text && _jsx("span", { className: "seen", children: s.text }), _jsx("span", { className: "why", children: s.why.join(" · ") }), _jsx("span", { className: "tick", children: has(s.media.id) ? "✓ Using" : "Use" })] }, s.media.id))) })), _jsxs("div", { className: "flow-nav", children: [ranked.length > PAGE && (_jsx("button", { type: "button", className: "btn", onClick: () => setPage((p) => p + 1), children: "Suggest different media" })), _jsx("button", { type: "button", className: "btn ghost", onClick: () => setPicking(true), children: "Choose from Drive" }), _jsx("button", { type: "button", className: "btn ghost", onClick: () => fileInput.current?.click(), disabled: busy, children: busy ? "Adding…" : "Upload" }), _jsx("input", { ref: fileInput, type: "file", accept: "image/*,video/*", multiple: true, hidden: true, onChange: (e) => e.target.files && upload(e.target.files) })] }), slot.media.length > 0 && (_jsxs(_Fragment, { children: [_jsxs("h3", { style: { marginTop: 22 }, children: ["Your ", slot.format === "story" ? "story frames" : "post"] }), _jsx("div", { className: "chosen-row", children: slot.media.map((m, i) => (_jsxs("div", { className: "chosen", children: [_jsx(Cropped, { media: m, format: slot.format }), _jsx("div", { className: "hint", children: cropNote(m, slot.format) }), _jsx(FitNote, { media: m, slot: slot, all: cal.slots, lib: lib }), _jsxs("div", { className: "row-btns", children: [slot.media.length > 1 && (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "btn small ghost", onClick: () => move(i, -1), disabled: !i, "aria-label": "Move earlier", children: "\u2039" }), _jsx("button", { type: "button", className: "btn small ghost", onClick: () => move(i, 1), disabled: i === slot.media.length - 1, "aria-label": "Move later", children: "\u203A" })] })), _jsx("button", { type: "button", className: "btn small ghost", onClick: () => toggle(m), children: "Remove" })] })] }, m.id))) })] })), _jsx("div", { className: "flow-nav", children: _jsx("button", { type: "button", className: "btn primary", disabled: !slot.media.length, onClick: () => next(), children: "Next: B-roll" }) }), picking && (_jsx(MediaPicker, { lib: lib, onClose: () => setPicking(false), onPick: (items) => {
                    setPicking(false);
                    setMedia([...slot.media, ...items.filter((i) => !has(i.id))]);
                } }))] }));
}
/**
 * Optional: turn the chosen photos into one B-roll video, preview it, then
 * use it or keep the photos.
 */
export function BrollStep({ slot, next }) {
    const photos = (slot.stillMedia ?? slot.media).filter(isImage);
    const usingBroll = !!slot.stillMedia;
    const [progress, setProgress] = useState(null);
    const [error, setError] = useState(null);
    const [made, setMade] = useState(null);
    const [saving, setSaving] = useState(false);
    const current = usingBroll ? slot.media.find(isVideo) : undefined;
    const [watch, setWatch] = useState(false);
    const video = useVideoUrl(current, watch);
    const make = async () => {
        setError(null);
        try {
            const { renderBrollVideo } = await import("../../lib/render");
            const plan = brollPlan(photos);
            const blob = await renderBrollVideo(plan, setProgress);
            setMade({ blob, url: URL.createObjectURL(blob), seconds: Math.round(plan.length * BROLL_VIDEO_SHOT) });
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setProgress(null);
        }
    };
    const use = async () => {
        if (!made)
            return;
        setSaving(true);
        setError(null);
        try {
            const { BROLL_FOLDER, connectDrive, saveToAppFolder } = await import("../../lib/drive");
            await connectDrive();
            const { isFolder: _f, ...ref } = await saveToAppFolder(BROLL_FOLDER, brollVideoName(slot.title), made.blob, "video/mp4");
            const still = slot.stillMedia ?? slot.media;
            const vid = { ...ref, width: ref.width ?? 1080, height: ref.height ?? 1920, durationSec: ref.durationSec ?? made.seconds };
            // A grid post with a video goes out as a single video post.
            next({ media: [vid], stillMedia: still, format: slot.format === "carousel" ? "post" : slot.format, song: slot.song ? { ...slot.song, bakedInto: undefined } : undefined });
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setSaving(false);
        }
    };
    const keepPhotos = () => next({ media: slot.stillMedia ?? slot.media, stillMedia: undefined, format: slot.format === "post" && (slot.stillMedia?.length ?? 0) > 1 ? "carousel" : slot.format });
    return (_jsxs("div", { className: "flow-card", children: [_jsx("h3", { children: "B-roll" }), usingBroll ? (_jsxs(_Fragment, { children: [_jsxs("p", { children: ["This post uses a B-roll video made from ", photos.length, " photo", photos.length === 1 ? "" : "s", "."] }), video.url ? _jsx("video", { className: "broll-preview", src: video.url, controls: true, autoPlay: true, muted: true, playsInline: true }) : (_jsx("button", { type: "button", className: "btn", onClick: () => setWatch(true), disabled: video.loading, children: video.loading ? "Loading…" : "Watch it" })), _jsxs("div", { className: "flow-nav", children: [_jsx("button", { type: "button", className: "btn primary", onClick: () => next(), children: "Keep the B-roll video" }), _jsx("button", { type: "button", className: "btn", onClick: keepPhotos, children: "Rather keep the photos" })] })] })) : !photos.length ? (_jsxs(_Fragment, { children: [_jsx("p", { className: "hint", children: "B-roll is made from photos, and this post has none." }), _jsx("div", { className: "flow-nav", children: _jsx("button", { type: "button", className: "btn primary", onClick: () => next(), children: "Next: music" }) })] })) : made ? (_jsxs(_Fragment, { children: [_jsxs("p", { children: ["Here's the ", made.seconds, "-second B-roll. Use it, or keep the photos as they are."] }), _jsx("video", { className: "broll-preview", src: made.url, controls: true, autoPlay: true, muted: true, loop: true, playsInline: true }), _jsxs("div", { className: "flow-nav", children: [_jsx("button", { type: "button", className: "btn primary", onClick: use, disabled: saving, children: saving ? "Saving to Drive…" : "Use the B-roll video" }), _jsx("button", { type: "button", className: "btn", onClick: () => next(), disabled: saving, children: "Rather keep the photos" })] })] })) : (_jsxs(_Fragment, { children: [_jsxs("p", { children: ["Make a short B-roll video from the ", photos.length, " photo", photos.length === 1 ? "" : "s", " you chose? Each one gets a slow, handheld-style camera move, cut together.", slot.format === "reel" ? " A reel needs video, so this is the quickest way to one." : ""] }), _jsxs("div", { className: "flow-nav", children: [_jsx("button", { type: "button", className: "btn primary", onClick: make, disabled: !!progress, children: "Make a B-roll video" }), _jsx("button", { type: "button", className: "btn", onClick: () => next(), disabled: !!progress, children: "No thanks, keep the photos" })] }), progress && (_jsxs("div", { className: "progress", role: "progressbar", "aria-valuenow": Math.round(progress.value * 100), children: [_jsx("div", { style: { width: `${Math.round(progress.value * 100)}%` } }), _jsx("span", { children: progress.label })] }))] })), error && _jsx("div", { className: "bad", children: error })] }));
}
