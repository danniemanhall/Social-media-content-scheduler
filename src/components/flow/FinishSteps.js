import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { suggestTime } from "../../lib/bestTime";
import { isVideo } from "../../lib/reel";
import { captionOptions, ctaOptions, hashtagOptions, HASHTAG_LIMIT, moodsFor, nextClaudeRun, pixabayUrl, rankTracks } from "../../lib/postSuggest";
import { creditFromName, creditOf, downloadFreeTrack, fileNameOf, lengthOf, licenseLabel, searchFreeMusic } from "../../lib/freeMusic";
import { GridPreview } from "../GridPreview";
import { PostingPanel } from "../PostingPanel";
import { ReelEditor } from "../ReelEditor";
import { framesOf, InstagramPreview } from "./InstagramPreview";
const CAPTION_LIMIT = 2200;
export function MusicStep({ slot, save, next }) {
    const moods = moodsFor(slot);
    const [tracks, setTracks] = useState(null);
    const [error, setError] = useState(null);
    const [playing, setPlaying] = useState(null);
    const [igSong, setIgSong] = useState(slot.song?.source === "instagram" ? slot.song.title : "");
    const [progress, setProgress] = useState(null);
    const upload = useRef(null);
    const frames = framesOf(slot);
    const video = frames.find(isVideo);
    const reelToRender = slot.format === "reel" && !slot.render && !(slot.media.length === 1 && video);
    const load = async () => {
        setError(null);
        try {
            const { connectDrive, listMusic } = await import("../../lib/drive");
            await connectDrive();
            setTracks(await listMusic());
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
    };
    useEffect(() => void load(), []);
    useEffect(() => () => { if (playing)
        URL.revokeObjectURL(playing.url); }, [playing]);
    const ranked = useMemo(() => (tracks ? rankTracks(tracks, moods) : []), [tracks, moods]);
    const preview = async (t) => {
        if (playing?.id === t.id)
            return setPlaying(null);
        const { downloadFile } = await import("../../lib/drive");
        setPlaying({ id: t.id, url: URL.createObjectURL(await downloadFile(t.id)) });
    };
    const songTitle = (name) => name.replace(/\.[a-z0-9]+$/i, "").replace(/ \((CC0|CC BY[^)]*)\)$/i, "");
    const choose = (t) => save({ song: { title: songTitle(t.name), source: "library", driveId: t.id, credit: creditFromName(t.name) }, music: "royalty-free" });
    // Free music library (Openverse / Jamendo, CC0 and CC BY only).
    const [freeQuery, setFreeQuery] = useState(moods[0]?.free ?? "instrumental");
    const [free, setFree] = useState(null);
    const [freeBusy, setFreeBusy] = useState(null);
    const [freeError, setFreeError] = useState(null);
    const searchFree = async (query, page = 1) => {
        setFreeQuery(query);
        setFreeError(null);
        setFreeBusy("search");
        try {
            const r = await searchFreeMusic(query, page);
            setFree((f) => ({ query, page, more: r.more, tracks: page > 1 && f ? [...f.tracks, ...r.tracks.filter((t) => !f.tracks.some((x) => x.id === t.id))] : r.tracks }));
        }
        catch (e) {
            setFreeError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setFreeBusy(null);
        }
    };
    useEffect(() => void searchFree(freeQuery), []);
    const useFree = async (t) => {
        setFreeError(null);
        setFreeBusy(t.id);
        try {
            const { saveTrack } = await import("../../lib/drive");
            const name = fileNameOf(t);
            const existing = tracks?.find((x) => x.name === name);
            const saved = existing ?? (await saveTrack(new File([await downloadFreeTrack(t)], name, { type: "audio/mpeg" })));
            if (!existing)
                setTracks((ts) => [...(ts ?? []), saved]);
            save({ song: { title: `${t.title} by ${t.creator}`, source: "library", driveId: saved.id, credit: creditOf(t), link: t.page }, music: "royalty-free" });
        }
        catch (e) {
            setFreeError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setFreeBusy(null);
        }
    };
    const bake = async () => {
        if (!video || !slot.song?.driveId)
            return;
        setError(null);
        try {
            const { addMusic } = await import("../../lib/render");
            const { downloadFile, saveToAppFolder, BROLL_FOLDER } = await import("../../lib/drive");
            const track = await downloadFile(slot.song.driveId);
            const out = await addMusic(video, track, setProgress, slot.song.credit);
            setProgress({ value: 1, label: "Saving to Drive…" });
            const name = `${slot.date} ${slot.title.slice(0, 40)} with music.mp4`.replace(/[\\/:*?"<>|]/g, "-");
            const { isFolder: _f, ...ref } = await saveToAppFolder(BROLL_FOLDER, name, out, "video/mp4");
            const withMusic = { ...ref, width: video.width ?? 1080, height: video.height ?? 1920, durationSec: video.durationSec };
            if (slot.render?.driveId === video.id)
                save({ render: { ...slot.render, driveId: ref.id, link: ref.link, name }, song: { ...slot.song, bakedInto: ref.id } });
            else
                save({ media: slot.media.map((m) => (m.id === video.id ? withMusic : m)), song: { ...slot.song, bakedInto: ref.id } });
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setProgress(null);
        }
    };
    const addTrack = async (f) => {
        try {
            const { saveTrack } = await import("../../lib/drive");
            const t = await saveTrack(f);
            setTracks((ts) => [...(ts ?? []), t]);
            choose(t);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
    };
    const lib = slot.song?.source === "library";
    return (_jsxs("div", { className: "flow-card", children: [_jsx("h3", { children: "Music" }), _jsxs("p", { className: "hint", children: ["Suggested for a ", slot.pillar.toLowerCase(), " ", slot.format === "story" ? "story" : slot.format === "reel" ? "reel" : "post", ": ", moods.map((m) => m.label.toLowerCase()).join(", "), ". Calm and warm, to suit Roopip."] }), _jsxs("div", { className: "free-music", children: [_jsx("h4", { children: "Free music to choose from" }), _jsx("p", { className: "hint", children: "Instrumental tracks from Jamendo that may be used commercially (CC0 or CC BY). Press \u25B6 to listen. \"Use this\" saves the track to the \"Roopip music\" folder in Drive. Where the licence asks for a credit, the app puts a small one in the corner of the video for the last 2 seconds." }), _jsx("div", { className: "chips", children: moods.map((m) => (_jsx("button", { type: "button", className: `chip tag ${free?.query === m.free ? "on" : ""}`, onClick: () => searchFree(m.free), children: m.label }, m.label))) }), _jsxs("form", { className: "idea-ask", onSubmit: (e) => (e.preventDefault(), searchFree(freeQuery)), children: [_jsx("input", { type: "search", "aria-label": "Search free music", placeholder: "Search, e.g. piano, guitar, jazz, ambient", value: freeQuery, onChange: (e) => setFreeQuery(e.target.value) }), _jsx("button", { type: "submit", className: "btn", disabled: freeBusy === "search", children: "Search" })] }), _jsxs("div", { className: "music-list", children: [freeBusy === "search" && !free && _jsx("p", { className: "hint", children: "Finding music\u2026" }), free && free.tracks.length === 0 && freeBusy !== "search" && _jsxs("p", { className: "hint", children: ["Nothing suitable for \"", free.query, "\". Try one simple word, like piano or guitar."] }), free?.tracks.map((t) => {
                                const chosen = slot.song?.source === "library" && slot.song.link === t.page && !!t.page;
                                return (_jsxs("div", { className: `track ${chosen ? "on" : ""}`, children: [_jsx("button", { type: "button", className: "btn small ghost", onClick: () => setPlaying(playing?.id === t.id ? null : { id: t.id, url: t.url }), "aria-label": `Play ${t.title}`, children: playing?.id === t.id ? "■" : "▶" }), _jsxs("span", { className: "name", title: `${t.title} by ${t.creator}`, children: [t.title, " ", _jsxs("span", { className: "dim", children: ["\u00B7 ", t.creator] })] }), _jsx("span", { className: "dim", children: lengthOf(t.seconds) }), _jsx("span", { className: "chip", title: licenseLabel(t), children: t.license === "cc0" ? "CC0" : "CC BY" }), _jsx("button", { type: "button", className: "btn small", disabled: !!freeBusy, onClick: () => useFree(t), children: freeBusy === t.id ? "Saving…" : chosen ? "✓ Chosen" : "Use this" })] }, t.id));
                            }), free?.more && (_jsx("button", { type: "button", className: "btn small ghost", disabled: !!freeBusy, onClick: () => searchFree(free.query, free.page + 1), children: freeBusy === "search" ? "Loading…" : "More tracks" })), freeError && _jsx("div", { className: "bad", children: freeError })] }), slot.song?.credit && _jsxs("p", { className: "hint", children: ["Credit on the video: ", slot.song.credit] })] }), _jsx("h4", { children: "Your music folder" }), _jsxs("div", { className: "music-list", children: [tracks === null && !error && _jsx("p", { className: "hint", children: "Looking in the \"Roopip music\" folder in Drive\u2026" }), tracks?.length === 0 && (_jsxs("p", { className: "hint", children: ["The \"Roopip music\" folder in Drive is empty. Pick a free track above, or add tracks you're allowed to use commercially, for example from Pixabay Music:", " ", moods.map((m, i) => (_jsxs("span", { children: [i ? ", " : "", _jsx("a", { href: pixabayUrl(m), target: "_blank", rel: "noopener noreferrer", children: m.label.toLowerCase() })] }, m.label))), ". Put a mood word in the file name (\"calm acoustic \u2026\") and the app matches it to posts."] })), ranked.slice(0, 8).map(({ track, mood }) => (_jsxs("div", { className: `track ${slot.song?.driveId === track.id ? "on" : ""}`, children: [_jsx("button", { type: "button", className: "btn small ghost", onClick: () => preview(track), "aria-label": `Play ${track.name}`, children: playing?.id === track.id ? "■" : "▶" }), _jsx("span", { className: "name", children: songTitle(track.name) }), mood && _jsx("span", { className: "chip", children: mood }), _jsx("button", { type: "button", className: "btn small", onClick: () => choose(track), children: slot.song?.driveId === track.id ? "✓ Chosen" : "Use this" })] }, track.id))), playing && _jsx("audio", { src: playing.url, autoPlay: true, controls: true, className: "track-audio", onEnded: () => setPlaying(null) }), _jsx("button", { type: "button", className: "btn small ghost", onClick: () => upload.current?.click(), children: "Add a track to the music folder" }), _jsx("input", { ref: upload, type: "file", accept: "audio/*", hidden: true, onChange: (e) => e.target.files?.[0] && addTrack(e.target.files[0]) })] }), lib && (_jsx("div", { className: "banner", children: video && !reelToRender ? (slot.song?.bakedInto ? (_jsxs(_Fragment, { children: ["\u2713 \"", slot.song.title, "\" is in the video, so this posts automatically."] })) : (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", className: "btn small primary", onClick: bake, disabled: !!progress, children: ["Add \"", slot.song.title, "\" to the video"] }), " ", _jsx("span", { className: "hint", children: "Baked into the file, so Instagram gets it with sound and the app can post it for you." })] }))) : reelToRender ? (_jsx(_Fragment, { children: "The reel editor adds this track when it renders the reel (in the preview step), so it posts automatically." })) : (_jsx(_Fragment, { children: "Instagram doesn't let apps add music to photos, so with photos this track can't be posted automatically. Make a B-roll video in the B-roll step and the track goes into it, or use a song saved on Instagram below and post by hand." })) })), progress && (_jsxs("div", { className: "progress", role: "progressbar", "aria-valuenow": Math.round(progress.value * 100), children: [_jsx("div", { style: { width: `${Math.round(progress.value * 100)}%` } }), _jsx("span", { children: progress.label })] })), _jsxs("div", { className: "field", style: { marginTop: 18 }, children: [_jsx("label", { htmlFor: "ig-song", children: "Or a song you've saved on Instagram" }), _jsxs("div", { className: "idea-ask", children: [_jsx("input", { id: "ig-song", type: "text", placeholder: "Song and artist", value: igSong, onChange: (e) => setIgSong(e.target.value) }), _jsx("button", { type: "button", className: "btn", disabled: !igSong.trim(), onClick: () => save({ song: { title: igSong.trim(), source: "instagram" }, music: "instagram" }), children: slot.song?.source === "instagram" && slot.song.title === igSong.trim() ? "✓ Saved" : "Use this song" })] }), _jsxs("div", { className: "hint", children: ["Instagram's own music can only be added in the Instagram app, so this post won't go out automatically. When it's due, the app shows a reminder to post it and add \"", igSong || "the song", "\"."] })] }), error && _jsx("div", { className: "bad", children: error }), _jsxs("div", { className: "flow-nav", children: [_jsx("button", { type: "button", className: "btn primary", onClick: () => next(), children: "Next: caption" }), _jsx("button", { type: "button", className: "btn ghost", onClick: () => next({ song: undefined, music: "none" }), children: "No music" })] })] }));
}
function Options({ options, value, onPick, name }) {
    return (_jsx("div", { className: "options", role: "radiogroup", "aria-label": name, children: options.map((o) => (_jsx("button", { type: "button", role: "radio", "aria-checked": o === value, className: `option ${o === value ? "on" : ""}`, onClick: () => onPick(o), children: o }, o))) }));
}
export function WordsStep({ slot, cal, save, next }) {
    const idea = cal.ideas.find((i) => i.id === slot.ideaId);
    const captions = useMemo(() => captionOptions(slot, idea?.caption, cal.ideas), [slot.pillar, slot.title, slot.prompt, slot.product, idea?.caption, slot.captionOptions?.join(), cal.ideas.length]); // eslint-disable-line react-hooks/exhaustive-deps
    const ctas = useMemo(() => ctaOptions(slot, idea?.cta), [slot.pillar, slot.format, idea?.cta]); // eslint-disable-line react-hooks/exhaustive-deps
    const tags = useMemo(() => [...new Set([...slot.hashtags, ...hashtagOptions({ ...slot, hashtags: idea?.hashtags ?? slot.hashtags })])], [slot.ideaId]); // eslint-disable-line react-hooks/exhaustive-deps
    const [extraTag, setExtraTag] = useState("");
    const full = [slot.caption, slot.cta, slot.hashtags.join(" ")].filter(Boolean).join("\n\n");
    useEffect(() => {
        // First visit: start with the five most useful hashtags.
        if (slot.hashtags.length > HASHTAG_LIMIT || (!slot.hashtags.length && tags.length))
            save({ hashtags: tags.slice(0, HASHTAG_LIMIT) });
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const toggleTag = (t) => {
        if (slot.hashtags.includes(t))
            save({ hashtags: slot.hashtags.filter((x) => x !== t) });
        else if (slot.hashtags.length < HASHTAG_LIMIT)
            save({ hashtags: [...slot.hashtags, t] });
    };
    return (_jsxs("div", { className: "flow-card", children: [_jsx("h3", { children: "Caption" }), _jsx("p", { className: "hint", children: "Built from your idea in the Roopip voice. Pick one, then edit it so it sounds like you." }), _jsx(Options, { name: "Caption options", options: captions, value: slot.caption, onPick: (caption) => save({ caption }) }), _jsx("textarea", { className: "big", value: slot.caption, onChange: (e) => save({ caption: e.target.value }), "aria-label": "Caption" }), _jsxs("div", { className: `counter ${full.length > CAPTION_LIMIT ? "over" : ""}`, children: [full.length, " / ", CAPTION_LIMIT, " with call to action and hashtags"] }), slot.askClaude ? (_jsxs("p", { className: "hint ask-note", children: ["\u2713 Asked. Claude will read your idea and write 3 captions in the Roopip voice, ", nextClaudeRun(), ". They'll appear at the top of this list. Pick one of these for now and keep going; you can swap it before the post goes out."] })) : (_jsx("button", { type: "button", className: "linkish", onClick: () => save({
                    askClaude: true,
                    notes: `Write 3 caption options in our voice for this post (captionOptions), based on its idea: ${[slot.title, slot.prompt].filter(Boolean).join(". ")}`,
                }), children: "Want captions written from scratch? Ask Claude to write 3 in our voice" })), _jsx("h3", { style: { marginTop: 20 }, children: "Call to action" }), _jsx(Options, { name: "Call to action options", options: ctas, value: slot.cta, onPick: (cta) => save({ cta }) }), _jsx("input", { type: "text", value: slot.cta, onChange: (e) => save({ cta: e.target.value }), "aria-label": "Call to action" }), _jsx("h3", { style: { marginTop: 20 }, children: "Hashtags" }), _jsxs("p", { className: "hint", children: ["Instagram allows ", HASHTAG_LIMIT, " per post now, so pick the ", HASHTAG_LIMIT, " that fit best. ", slot.hashtags.length, " of ", HASHTAG_LIMIT, " chosen."] }), _jsx("div", { className: "tag-chips", children: [...new Set([...tags, ...slot.hashtags])].map((t) => (_jsx("button", { type: "button", className: `chip tag ${slot.hashtags.includes(t) ? "on" : ""}`, "aria-pressed": slot.hashtags.includes(t), onClick: () => toggleTag(t), disabled: !slot.hashtags.includes(t) && slot.hashtags.length >= HASHTAG_LIMIT, children: t }, t))) }), _jsxs("form", { className: "idea-ask", onSubmit: (e) => {
                    e.preventDefault();
                    const t = extraTag.trim().replace(/^#?/, "#").replace(/\s+/g, "").toLowerCase();
                    if (t.length > 1 && slot.hashtags.length < HASHTAG_LIMIT && !slot.hashtags.includes(t))
                        save({ hashtags: [...slot.hashtags, t] });
                    setExtraTag("");
                }, children: [_jsx("input", { type: "text", placeholder: "Add your own hashtag", value: extraTag, onChange: (e) => setExtraTag(e.target.value) }), _jsx("button", { type: "submit", className: "btn", disabled: slot.hashtags.length >= HASHTAG_LIMIT, children: "Add" })] }), _jsx("div", { className: "flow-nav", children: _jsx("button", { type: "button", className: "btn primary", disabled: !slot.caption.trim(), onClick: () => next(), children: "Next: time" }) })] }));
}
export function TimeStep({ slot, cal, save, next }) {
    const s = useMemo(() => suggestTime(slot, cal.slots), [slot.id, slot.date, slot.format, cal.slots]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (!slot.timeWhy)
            save({ time: s.time, timeWhy: s.why });
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    return (_jsxs("div", { className: "flow-card", children: [_jsx("h3", { children: "When to post" }), _jsxs("div", { className: "banner", children: [_jsxs("b", { children: ["Suggested: ", s.time] }), " ", s.basis === "own" ? "(from Roopip's own Instagram numbers)" : "(from published research, until Roopip has its own numbers)", _jsx("div", { className: "hint", children: s.why })] }), _jsxs("div", { className: "row", style: { marginTop: 12 }, children: [_jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "f-date", children: "Date" }), _jsx("input", { id: "f-date", type: "date", value: slot.date, onChange: (e) => e.target.value && save({ date: e.target.value }) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "f-time", children: "Time" }), _jsx("input", { id: "f-time", type: "time", value: slot.time, onChange: (e) => save({ time: e.target.value, timeWhy: e.target.value === s.time ? s.why : "Chosen by hand." }) })] })] }), _jsxs("div", { className: "tag-chips", children: [_jsx("span", { className: "hint", children: "Also good:" }), [s.time, ...s.alternatives].map((t) => (_jsx("button", { type: "button", className: `chip tag ${slot.time === t ? "on" : ""}`, onClick: () => save({ time: t, timeWhy: t === s.time ? s.why : "One of the other good times." }), children: t }, t)))] }), _jsx("div", { className: "flow-nav", children: _jsx("button", { type: "button", className: "btn primary", onClick: () => next(), children: "Next: preview" }) })] }));
}
const STATUS_HELP = "Status shows where the post is: being made, waiting for Carli's approval, approved, scheduled to go out, then posted. The app moves it along as you go.";
export function PreviewStep({ slot, cal, save, onClose }) {
    const needsRender = slot.format === "reel" && !slot.render && !(slot.media.length === 1 && isVideo(slot.media[0]));
    const byHand = slot.music === "instagram" && slot.song?.source === "instagram";
    const grid = slot.format === "post" || slot.format === "carousel";
    return (_jsxs("div", { className: "flow-preview", children: [_jsxs("div", { children: [_jsx(InstagramPreview, { slot: slot }), _jsx("p", { className: "hint", style: { textAlign: "center" }, children: slot.format === "story" ? "Tap the right side for the next frame, the left to go back, hold to pause." : grid && slot.media.length > 1 ? "Swipe or use the arrows to see each photo." : slot.format === "reel" ? "Tap to play." : "" })] }), _jsxs("div", { className: "flow-card", children: [_jsx("h3", { children: "Looks right?" }), needsRender && (_jsxs("div", { className: "field", children: [_jsx("div", { className: "label", children: "Render the reel first" }), _jsx(ReelEditor, { slot: slot, save: save })] })), byHand && (_jsxs("div", { className: "banner warn", children: ["Posted by hand: when it's due, the app reminds you to open Instagram, post it and add ", _jsx("b", { children: slot.song.title }), "."] })), _jsx("p", { className: "hint", children: STATUS_HELP }), ["idea", "media", "editing"].includes(slot.status) && (_jsxs("div", { className: "flow-nav", children: [_jsx("button", { type: "button", className: "btn primary", onClick: () => save({ status: "review", step: "done" }), children: "Send to Carli for approval" }), _jsx("button", { type: "button", className: "btn", onClick: () => save({ status: "approved", step: "done" }), children: "It's approved, schedule it" })] })), slot.status === "review" && (_jsxs("div", { className: "flow-nav", children: [_jsx("span", { className: "hint", children: "Waiting for Carli's approval." }), _jsx("button", { type: "button", className: "btn primary", onClick: () => save({ status: "approved" }), children: "Approve" })] })), ["approved", "scheduled", "posted"].includes(slot.status) && _jsx(PostingPanel, { slot: slot, save: save }), grid && (_jsxs("div", { style: { marginTop: 18 }, children: [_jsx("div", { className: "label", children: "Where it lands on the grid" }), _jsx(GridPreview, { slots: cal.slots, highlight: slot.id })] })), _jsx("div", { className: "flow-nav", children: _jsx("button", { type: "button", className: "btn ghost", onClick: onClose, children: "Back to the calendar" }) })] })] }));
}
