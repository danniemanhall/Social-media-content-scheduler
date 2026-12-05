import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { FORMAT_LABEL, PILLARS, STATUS_LABEL, STATUS_ORDER } from "../lib/brand";
import { checkMedia } from "../lib/media";
import { addLocalFile, getFile } from "../lib/localMedia";
import { MediaPicker } from "./MediaPicker";
import { ReelEditor } from "./ReelEditor";
import { PostingPanel } from "./PostingPanel";
import { CanvaPanel } from "./CanvaPanel";
import { BrollPanel } from "./BrollPanel";
import { BrollVideoPanel } from "./BrollVideoPanel";
import { FitNote, SuggestedMedia } from "./MediaSuggestions";
import { Thumb } from "./Thumb";
import { kindOf } from "./Tile";
import { EventBrief } from "./EventBrief";
const CAPTION_LIMIT = 2200;
const HASHTAG_LIMIT = 5; // Instagram's limit since December 2025
export function SlotDrawer({ slot, cal, lib, events, onClose, onGuided, }) {
    const [draft, setDraft] = useState(slot);
    const [over, setOver] = useState(false);
    const [busy, setBusy] = useState(false);
    const [picking, setPicking] = useState(false);
    const [copied, setCopied] = useState(false);
    const [brollPhoto, setBrollPhoto] = useState(null);
    const [choosingVideo, setChoosingVideo] = useState(false);
    const [brollVideo, setBrollVideo] = useState(false);
    const fileInput = useRef(null);
    useEffect(() => setDraft(slot), [slot]);
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);
    const save = (patch) => {
        const next = { ...draft, ...patch };
        if (patch.media && next.status === "idea" && next.media.length)
            next.status = "media";
        setDraft(next);
        void cal.update(next);
    };
    const addFiles = async (files) => {
        setBusy(true);
        try {
            const refs = [];
            for (const f of Array.from(files)) {
                if (f.type.startsWith("image/") || f.type.startsWith("video/"))
                    refs.push(await addLocalFile(f));
            }
            if (refs.length)
                save({ media: [...draft.media, ...refs] });
        }
        finally {
            setBusy(false);
        }
    };
    const onDrop = (e) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer.files.length)
            void addFiles(e.dataTransfer.files);
    };
    const openMedia = async (m) => {
        if (m.source === "drive" && m.link)
            return window.open(m.link, "_blank", "noopener");
        const blob = await getFile(m.id);
        if (blob)
            window.open(URL.createObjectURL(blob), "_blank", "noopener");
        else
            alert("The original file is on the device it was added from.");
    };
    const fullCaption = [draft.caption, draft.cta, draft.hashtags.join(" ")].filter(Boolean).join("\n\n");
    const copyCaption = async () => {
        await navigator.clipboard.writeText(fullCaption);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };
    const shuffle = async () => {
        const next = await cal.shuffle(draft.id);
        if (next)
            setDraft(next);
    };
    const undoClaude = async () => {
        const next = await cal.undoClaude(draft.id);
        if (next)
            setDraft(next);
    };
    const postPhotos = draft.media.filter((m) => m.mimeType.startsWith("image/"));
    const startVideo = (m) => {
        setChoosingVideo(false);
        setBrollPhoto(m);
    };
    const k = kindOf(draft);
    return (_jsxs(_Fragment, { children: [_jsx("div", { className: "scrim", onClick: onClose }), _jsxs("aside", { className: "drawer editor", role: "dialog", "aria-modal": "true", "aria-label": draft.title, children: [_jsxs("header", { children: [_jsxs("div", { style: { flex: 1 }, children: [_jsx("h2", { children: draft.title }), _jsxs("div", { className: "chips", children: [_jsx("span", { className: `chip fmt ${k}`, children: FORMAT_LABEL[draft.format] }), _jsx("span", { className: "chip", children: draft.pillar }), draft.product && _jsx("span", { className: "chip", children: draft.product })] })] }), onGuided && (_jsx("button", { className: "btn small ghost", type: "button", onClick: onGuided, children: "Step by step" })), _jsx("button", { className: "btn ghost", onClick: onClose, "aria-label": "Close", children: "\u2715" })] }), draft.claude && (_jsxs("div", { className: "claude-note", role: "note", children: [_jsxs("div", { className: "label", children: ["\u2726 Claude, ", new Date(draft.claude.at).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })] }), _jsx("p", { children: draft.claude.note }), _jsxs("div", { className: "actions", children: [draft.claude.previous && Object.keys(draft.claude.previous).length > 0 && (_jsx("button", { className: "btn small", type: "button", onClick: undoClaude, children: "Undo Claude's changes" })), _jsx("button", { className: "btn small ghost", type: "button", onClick: () => save({ claude: undefined }), children: "Dismiss" })] })] })), _jsxs("div", { className: "editor-cols", children: [_jsxs("div", { className: "editor-main", children: [events && (_jsx(EventBrief, { slot: draft, events: events, bank: cal.ideas, onUse: (i) => !draft.locked && save({ ideaId: i.id, title: i.title, prompt: i.prompt, shots: [...i.shots], caption: i.caption, hashtags: [...i.hashtags], cta: i.cta, pillar: i.pillar, product: i.product }) })), _jsxs("div", { className: "field", children: [_jsx("div", { className: "label", children: "The idea" }), _jsx("div", { className: "prompt", children: draft.prompt })] }), _jsxs("div", { className: "field", children: [_jsx("div", { className: "label", children: "Shot list" }), _jsx("ul", { className: "shots", children: draft.shots.map((s, i) => (_jsxs("li", { children: [_jsx("input", { type: "checkbox", id: `shot-${i}` }), _jsx("label", { htmlFor: `shot-${i}`, children: s })] }, i))) })] }), _jsxs("div", { className: "field", children: [_jsx("div", { className: "label", children: "Photos and videos" }), _jsxs("div", { className: `dropzone ${over ? "over" : ""}`, onDragOver: (e) => { e.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: onDrop, children: [busy ? "Adding…" : (_jsxs(_Fragment, { children: ["Drop files here, or", " ", _jsx("button", { className: "btn small", type: "button", onClick: () => setPicking(true), children: "Choose from Drive" }), " ", _jsx("button", { className: "btn small", type: "button", onClick: () => fileInput.current?.click(), children: "Upload" })] })), _jsx("input", { ref: fileInput, type: "file", accept: "image/*,video/*", multiple: true, hidden: true, onChange: (e) => e.target.files && addFiles(e.target.files) }), _jsx("div", { style: { fontSize: 12, marginTop: 6 }, children: k === "grid" ? "Grid: portrait 4:5 works best." : "Vertical 9:16 for reels and stories." })] }), draft.media.length > 0 && (_jsx("div", { className: "media-list", children: draft.media.map((m) => {
                                                    const check = m.width && m.height ? checkMedia(draft.format, m.width, m.height, m.durationSec) : null;
                                                    return (_jsxs("div", { className: "media-item", children: [_jsx("button", { type: "button", className: "img", style: { border: 0, width: "100%", padding: 0 }, onClick: () => openMedia(m), children: _jsx(Thumb, { media: m, className: "mthumb fill" }) }), _jsxs("div", { className: "meta", children: [_jsx("div", { title: m.name, style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: m.name }), check && _jsx("div", { className: check.ok ? "ok" : "bad", children: check.message }), m.source === "local" && _jsx("div", { style: { color: "var(--muted)" }, children: "Original on this device" }), _jsx(FitNote, { media: m, slot: draft, all: cal.slots, lib: lib }), m.mimeType.startsWith("image/") && (_jsx("button", { type: "button", className: "rm broll-btn", onClick: () => startVideo(m), title: "Turn this photo into short, natural video clips", children: "\uD83C\uDFAC Create video" })), _jsx("button", { type: "button", className: "rm", onClick: () => save({ media: draft.media.filter((x) => x.id !== m.id) }), children: "Remove" })] })] }, m.id));
                                                }) })), _jsxs("div", { className: "video-bar", children: [_jsx("button", { type: "button", className: "btn primary", onClick: () => setBrollVideo((v) => !v), "aria-expanded": brollVideo, children: "\uD83C\uDFAC Make a B-roll video for this post" }), _jsx("button", { type: "button", className: "btn", onClick: () => (postPhotos.length === 1 ? startVideo(postPhotos[0]) : setChoosingVideo((v) => !v)), children: "Clips from one photo" }), _jsx("span", { className: "hint", children: "Picks the lifestyle photos that fit the idea and films them like handheld footage." })] }), choosingVideo && (_jsxs("div", { className: "broll", children: [_jsx("b", { children: "Which photo?" }), postPhotos.length ? (_jsx("div", { className: "video-pick", children: postPhotos.map((m) => (_jsx("button", { type: "button", onClick: () => startVideo(m), title: m.name, children: _jsx(Thumb, { media: m, className: "mthumb" }) }, m.id))) })) : null, _jsxs("div", { className: "hint", children: [postPhotos.length ? "Or use " : "Add a photo to this post first, or use ", _jsx("b", { children: "\uD83C\uDFAC Create video" }), " on any suggested photo below."] })] })), brollVideo && _jsx(BrollVideoPanel, { slot: draft, all: cal.slots, lib: lib, save: save, onClose: () => setBrollVideo(false) }), brollPhoto && _jsx(BrollPanel, { slot: draft, photo: brollPhoto, save: save, onClose: () => setBrollPhoto(null) }, brollPhoto.id), _jsx(SuggestedMedia, { onVideo: startVideo, slot: draft, all: cal.slots, lib: lib, onAdd: (m) => {
                                                    const { path: _p, ...ref } = m;
                                                    save({ media: [...draft.media, ref] });
                                                } })] }), draft.brandCheck && (_jsxs("div", { className: `banner ${draft.brandCheck.ok ? "" : "warn"}`, style: { marginTop: -6 }, children: [_jsx("b", { children: "Claude's brand check" }), draft.brandCheck.mediaIds.join() !== draft.media.map((m) => m.id).join() && (_jsx("span", { className: "hint", children: " (from before the media changed; it runs again on the next check)" })), draft.brandCheck.ok && !draft.brandCheck.notes.length ? (_jsx("div", { children: "Fonts, text and colours all look on brand." })) : (_jsx("ul", { className: "fit-reasons", children: draft.brandCheck.notes.map((n) => (_jsx("li", { children: n }, n))) }))] })), _jsxs("div", { className: "field", children: [_jsx("div", { className: "label", children: "Canva" }), _jsx(CanvaPanel, { slot: draft, save: save })] }), draft.format === "reel" && (_jsxs("div", { className: "field", children: [_jsx("div", { className: "label", children: "Reel editor" }), _jsx(ReelEditor, { slot: draft, save: save })] }))] }), _jsxs("div", { className: "editor-side", children: [_jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "caption", children: "Caption" }), _jsx("textarea", { id: "caption", value: draft.caption, onChange: (e) => setDraft({ ...draft, caption: e.target.value }), onBlur: () => save({ caption: draft.caption }) }), _jsxs("div", { className: `counter ${fullCaption.length > CAPTION_LIMIT ? "over" : ""}`, children: [fullCaption.length, " / ", CAPTION_LIMIT, " with CTA and hashtags"] })] }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "cta", children: "Call to action" }), _jsx("input", { id: "cta", type: "text", value: draft.cta, onChange: (e) => setDraft({ ...draft, cta: e.target.value }), onBlur: () => save({ cta: draft.cta }) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "tags", children: "Hashtags" }), _jsx("input", { id: "tags", type: "text", value: draft.hashtags.join(" "), onChange: (e) => setDraft({ ...draft, hashtags: e.target.value.split(/\s+/).filter(Boolean) }), onBlur: () => save({ hashtags: draft.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)) }) }), _jsxs("div", { className: `counter ${draft.hashtags.length > HASHTAG_LIMIT ? "over" : ""}`, children: [draft.hashtags.length, " / ", HASHTAG_LIMIT] })] }), _jsxs("div", { className: "row", children: [_jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "date", children: "Date" }), _jsx("input", { id: "date", type: "date", value: draft.date, onChange: (e) => e.target.value && save({ date: e.target.value }) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "time", children: "Time" }), _jsx("input", { id: "time", type: "time", value: draft.time, onChange: (e) => save({ time: e.target.value }) })] })] }), _jsxs("div", { className: "row", children: [_jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "status", children: "Status" }), _jsx("select", { id: "status", value: draft.status, onChange: (e) => save({ status: e.target.value }), children: STATUS_ORDER.map((s) => (_jsx("option", { value: s, children: STATUS_LABEL[s] }, s))) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "pillar", children: "Pillar" }), _jsx("select", { id: "pillar", value: draft.pillar, onChange: (e) => save({ pillar: e.target.value }), children: PILLARS.map((p) => _jsx("option", { children: p }, p)) })] })] }), draft.format === "reel" && (_jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "music", children: "Music" }), _jsxs("select", { id: "music", value: draft.music, onChange: (e) => save({ music: e.target.value }), children: [_jsx("option", { value: "royalty-free", children: "Royalty-free track baked in (auto-posts)" }), _jsx("option", { value: "instagram", children: "Instagram music (I'll post it by hand)" }), _jsx("option", { value: "none", children: "No music" })] })] })), (["approved", "scheduled", "posted"].includes(draft.status) || draft.publish) && (_jsxs("div", { className: "field", children: [_jsx("div", { className: "label", children: "Posting" }), _jsx(PostingPanel, { slot: draft, save: save })] })), _jsxs("div", { className: "field", children: [_jsxs("label", { className: "toggle", htmlFor: "ask", children: [_jsx("input", { id: "ask", type: "checkbox", checked: draft.askClaude, onChange: (e) => save({ askClaude: e.target.checked }) }), "Ask Claude to help with this one"] }), _jsx("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 4 }, children: "Claude checks at about 7 AM, 12 PM and 8 PM. Say what you want in the notes, for example \"make the caption shorter\" or \"write this around the new olive placemats\". With no notes, Claude rewrites the caption, hashtags and call to action." })] }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "notes", children: "Notes" }), _jsx("textarea", { id: "notes", style: { minHeight: 70 }, placeholder: draft.askClaude ? "What should Claude do?" : "", value: draft.notes, onChange: (e) => setDraft({ ...draft, notes: e.target.value }), onBlur: () => save({ notes: draft.notes }) })] })] })] }), _jsxs("div", { className: "actions", children: [_jsx("button", { className: "btn primary", type: "button", onClick: copyCaption, children: copied ? "Copied" : "Copy caption" }), _jsx("button", { className: "btn", type: "button", onClick: shuffle, disabled: draft.locked, children: "Give me another idea" }), _jsx("button", { className: "btn", type: "button", onClick: () => save({ locked: !draft.locked }), children: draft.locked ? "Unlock" : "Lock this idea" }), _jsx("span", { className: "spacer" }), _jsx("button", { className: "btn danger", type: "button", onClick: () => {
                                    if (confirm("Remove this slot from the calendar?")) {
                                        void cal.remove(draft.id);
                                        onClose();
                                    }
                                }, children: "Remove slot" })] })] }), picking && (_jsx(MediaPicker, { lib: lib, onClose: () => setPicking(false), onPick: (items) => {
                    setPicking(false);
                    save({ media: [...draft.media, ...items.filter((i) => !draft.media.some((m) => m.id === i.id))] });
                } }))] }));
}
