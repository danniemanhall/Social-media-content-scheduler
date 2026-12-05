import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { HASHTAG_LIMIT } from "../../lib/postSuggest";
import { isVideo } from "../../lib/reel";
import { useImageUrl, useVideoUrl } from "./useMediaUrl";
/** What a post will show, in order. A rendered reel counts as one video. */
export function framesOf(slot) {
    if (slot.format === "reel" && slot.render?.driveId) {
        return [{ id: slot.render.driveId, source: "drive", name: slot.render.name, mimeType: "video/mp4", width: 1080, height: 1920, durationSec: slot.render.seconds }];
    }
    if (slot.format === "reel") {
        const v = slot.media.find(isVideo);
        return v ? [v] : slot.media.slice(0, 1);
    }
    if (slot.format === "post")
        return slot.media.slice(0, 1);
    return slot.media.slice(0, slot.format === "carousel" ? 10 : 20);
}
const when = (s) => {
    const d = new Date(`${s.date}T${s.time}:00+02:00`);
    return d.toLocaleString("en-ZA", { day: "numeric", month: "long", timeZone: "Africa/Johannesburg" });
};
/** One photo or video, cropped and centred the way Instagram will show it. */
function Frame({ media, play, onEnded, muted = true }) {
    const img = useImageUrl(media);
    const video = isVideo(media);
    const v = useVideoUrl(media, video && play);
    if (video && v.url)
        return _jsx("video", { className: "ig-media", src: v.url, autoPlay: play, muted: muted, playsInline: true, onEnded: onEnded, loop: !onEnded });
    return (_jsxs("div", { className: "ig-media", style: img ? { backgroundImage: `url("${img}")` } : undefined, children: [!img && _jsx("span", { className: "ig-missing", children: media.name }), video && _jsx("span", { className: "ig-playing", children: v.loading ? "Loading video…" : v.error ? v.error : "▶" })] }));
}
function Caption({ slot, full }) {
    const [open, setOpen] = useState(!!full);
    const tags = slot.hashtags.slice(0, HASHTAG_LIMIT).join(" ");
    const text = [slot.caption, slot.cta].filter(Boolean).join("\n\n");
    const short = text.split("\n")[0].slice(0, 80);
    if (!open && (short.length < text.length || tags)) {
        return (_jsxs("div", { className: "ig-caption", onClick: () => setOpen(true), children: [_jsx("b", { children: "roopip" }), " ", short.trim(), _jsx("span", { className: "ig-more", children: "\u2026 more" })] }));
    }
    return (_jsxs("div", { className: "ig-caption open", children: [_jsx("b", { children: "roopip" }), " ", text, tags && (_jsxs(_Fragment, { children: ["\n\n", _jsx("span", { className: "ig-tags", children: tags })] }))] }));
}
function Header({ slot, light }) {
    return (_jsxs("div", { className: `ig-top ${light ? "light" : ""}`, children: [_jsx("img", { src: "/apple-touch-icon.png", alt: "", className: "ig-av" }), _jsx("b", { children: "roopip" }), _jsx("span", { className: "ig-dim", children: slot.format === "story" ? "Now" : "" }), slot.song && (_jsxs("span", { className: "ig-song", title: slot.song.source === "instagram" ? "Added in Instagram when it's posted" : "Baked into the video", children: ["\u266B ", slot.song.title] }))] }));
}
/** A story: tap the right to go on, the left to go back, hold to pause. Photos show for 5 seconds. */
function StoryPreview({ slot, frames }) {
    const [i, setI] = useState(0);
    const [t, setT] = useState(0);
    const [paused, setPaused] = useState(false);
    const held = useRef(0);
    const cur = frames[Math.min(i, frames.length - 1)];
    const video = cur && isVideo(cur);
    useEffect(() => setT(0), [i]);
    useEffect(() => {
        if (paused || video || !frames.length)
            return;
        const id = setInterval(() => setT((x) => x + 0.02), 100);
        return () => clearInterval(id);
    }, [paused, video, frames.length, i]);
    useEffect(() => {
        if (t >= 1) {
            setT(0);
            setI((x) => (x + 1 < frames.length ? x + 1 : 0));
        }
    }, [t, frames.length]);
    const tap = (e) => {
        if (Date.now() - held.current > 300)
            return; // that was a hold
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX - r.left < r.width / 3)
            setI((x) => Math.max(0, x - 1));
        else
            setI((x) => (x + 1 < frames.length ? x + 1 : 0));
    };
    if (!cur)
        return _jsx("div", { className: "ig-phone story empty", children: "Add photos to see the story." });
    return (_jsxs("div", { className: "ig-phone story", onPointerDown: () => {
            held.current = Date.now();
            setPaused(true);
        }, onPointerUp: (e) => {
            setPaused(false);
            tap(e);
        }, onPointerLeave: () => setPaused(false), role: "group", "aria-label": `Story preview, frame ${i + 1} of ${frames.length}. Tap the right side for the next frame.`, children: [_jsx("div", { className: "ig-bars", children: frames.map((f, j) => (_jsx("span", { children: _jsx("i", { style: { width: j < i ? "100%" : j === i ? `${video ? 100 : Math.min(100, t * 100)}%` : "0%" } }) }, f.id + j))) }), _jsx(Header, { slot: slot, light: true }), _jsx(Frame, { media: cur, play: true, onEnded: () => setI((x) => (x + 1 < frames.length ? x + 1 : 0)) }, cur.id + i), slot.cta && _jsx("div", { className: "ig-sticker", children: slot.cta }), _jsx("div", { className: "ig-reply", children: "Send message" })] }));
}
function ReelPreview({ slot, frames }) {
    const [play, setPlay] = useState(false);
    const cur = frames[0];
    return (_jsxs("div", { className: "ig-phone reel", onClick: () => setPlay(true), children: [cur ? _jsx(Frame, { media: cur, play: play }) : _jsx("div", { className: "ig-media", children: _jsx("span", { className: "ig-missing", children: "Add video or photos to see the reel." }) }), !play && cur && isVideo(cur) && _jsx("button", { type: "button", className: "ig-bigplay", "aria-label": "Play", children: "\u25B6" }), _jsxs("div", { className: "ig-side", "aria-hidden": "true", children: [_jsx("span", { children: "\u2661" }), _jsx("span", { children: "\uD83D\uDCAC" }), _jsx("span", { children: "\u27A4" }), _jsx("span", { children: "\u22EF" })] }), _jsxs("div", { className: "ig-reel-foot", children: [_jsxs("div", { className: "ig-top light", style: { position: "static", padding: 0 }, children: [_jsx("img", { src: "/apple-touch-icon.png", alt: "", className: "ig-av" }), _jsx("b", { children: "roopip" }), _jsx("span", { className: "ig-follow", children: "Follow" })] }), _jsx(Caption, { slot: slot }), _jsxs("div", { className: "ig-audio", children: ["\u266B ", slot.song ? slot.song.title : slot.music === "none" ? "Original audio" : "roopip · Original audio"] })] })] }));
}
/** A grid post or carousel as it shows in the feed: swipe, or use the arrows. */
function FeedPreview({ slot, frames }) {
    const [i, setI] = useState(0);
    const start = useRef(null);
    const go = (d) => setI((x) => Math.min(frames.length - 1, Math.max(0, x + d)));
    return (_jsxs("div", { className: "ig-phone feed", children: [_jsx(Header, { slot: slot }), _jsxs("div", { className: "ig-carousel", onPointerDown: (e) => (start.current = e.clientX), onPointerUp: (e) => {
                    if (start.current !== null && Math.abs(e.clientX - start.current) > 30)
                        go(e.clientX < start.current ? 1 : -1);
                    start.current = null;
                }, children: [_jsx("div", { className: "ig-track", style: { transform: `translateX(-${i * 100}%)` }, children: frames.length ? frames.map((f, j) => _jsx(Frame, { media: f, play: j === i }, f.id + j)) : _jsx("div", { className: "ig-media", children: _jsx("span", { className: "ig-missing", children: "Add a photo to see the post." }) }) }), frames.length > 1 && (_jsxs(_Fragment, { children: [_jsxs("span", { className: "ig-count", children: [i + 1, "/", frames.length] }), i > 0 && _jsx("button", { type: "button", className: "ig-arrow left", onClick: () => go(-1), "aria-label": "Previous photo", children: "\u2039" }), i < frames.length - 1 && _jsx("button", { type: "button", className: "ig-arrow right", onClick: () => go(1), "aria-label": "Next photo", children: "\u203A" })] }))] }), _jsxs("div", { className: "ig-actions", "aria-hidden": "true", children: [_jsx("span", { children: "\u2661 \uD83D\uDCAC \u27A4" }), frames.length > 1 && (_jsx("span", { className: "ig-dots", children: frames.map((f, j) => _jsx("i", { className: j === i ? "on" : "" }, f.id + j)) })), _jsx("span", { children: "\uD83D\uDD16" })] }), _jsx(Caption, { slot: slot }), _jsx("div", { className: "ig-date", children: when(slot) })] }));
}
export function InstagramPreview({ slot }) {
    const frames = framesOf(slot);
    if (slot.format === "story")
        return _jsx(StoryPreview, { slot: slot, frames: frames });
    if (slot.format === "reel")
        return _jsx(ReelPreview, { slot: slot, frames: frames });
    return _jsx(FeedPreview, { slot: slot, frames: frames });
}
