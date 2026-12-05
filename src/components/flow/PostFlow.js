import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { FORMAT_LABEL } from "../../lib/brand";
import { dayName, shortDate } from "../../lib/dates";
import { isOpen } from "../../lib/planner";
import { applyIdea, formatsFor, nextClaudeRun, rankIdeas } from "../../lib/postSuggest";
import { suggestIdeas } from "../../lib/suggest";
import { addDays } from "../../lib/dates";
import { CanvaBrowser } from "./CanvaBrowser";
import { BrollStep, MediaStep } from "./MediaStep";
import { MusicStep, PreviewStep, TimeStep, WordsStep } from "./FinishSteps";
export const kindLabel = (s) => (s.format === "post" || s.format === "carousel" ? "grid post" : FORMAT_LABEL[s.format].toLowerCase());
const dateLabel = (s) => `${dayName(s.date)} ${shortDate(s.date)}`;
const STEP_LABEL = {
    canva: "Canva",
    idea: "Idea",
    heading: "Heading",
    shots: "Shot list",
    media: "Media",
    broll: "B-roll",
    music: "Music",
    words: "Caption",
    time: "Time",
    preview: "Preview",
    done: "Done",
};
export function stepsFor(slot) {
    if (slot.canvaDesign)
        return ["canva", "heading", "music", "words", "time", "preview"];
    return ["canva", "idea", "shots", "media", "broll", "music", "words", "time", "preview"];
}
/**
 * Making a post, one question at a time: Canva first, then the idea, shot
 * list, media, B-roll, music, words, time and a true-to-life preview.
 */
export function PostFlow({ slot, cal, lib, events, onClose, onDetails, }) {
    const [draft, setDraft] = useState(slot);
    // Typing saves after a short pause, so each key press isn't a save.
    const pending = useRef(null);
    const timer = useRef();
    const flush = () => {
        clearTimeout(timer.current);
        if (pending.current)
            void cal.update(pending.current);
        pending.current = null;
    };
    useEffect(() => {
        if (!pending.current)
            setDraft(slot);
    }, [slot]);
    useEffect(() => () => flush(), []); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);
    const steps = stepsFor(draft);
    const step = draft.step && steps.includes(draft.step) ? draft.step : draft.step === "done" ? "preview" : isOpen(draft) ? "canva" : "preview";
    const at = steps.indexOf(step);
    const save = (patch) => {
        setDraft((d) => {
            const n = { ...d, ...patch };
            if (patch.media && n.status === "idea" && n.media.length)
                n.status = "media";
            pending.current = n;
            return n;
        });
        clearTimeout(timer.current);
        timer.current = setTimeout(flush, "step" in patch || "media" in patch ? 0 : 600);
    };
    const go = (s, patch = {}) => save({ ...patch, step: s });
    const next = (patch = {}) => {
        const all = stepsFor({ ...draft, ...patch });
        const i = all.indexOf(step);
        go(all[Math.min(all.length - 1, i + 1)], patch);
    };
    const props = { slot: draft, events, cal, lib, save, next };
    return (_jsxs(_Fragment, { children: [_jsx("div", { className: "scrim", onClick: onClose }), _jsxs("section", { className: "drawer editor flow", role: "dialog", "aria-modal": "true", "aria-label": `Make the ${kindLabel(draft)} for ${dateLabel(draft)}`, children: [_jsxs("header", { children: [_jsxs("div", { style: { flex: 1 }, children: [_jsxs("div", { className: "flow-eyebrow", children: [_jsx("span", { className: `chip fmt ${draft.format === "post" || draft.format === "carousel" ? "grid" : draft.format}`, children: FORMAT_LABEL[draft.format] }), " ", dateLabel(draft), " \u00B7 ", draft.time] }), _jsx("h2", { children: draft.title || `Today's post suggestion is a ${kindLabel(draft)}` })] }), _jsx("button", { className: "btn small ghost", type: "button", onClick: onDetails, title: "Every field on one page, the way it was before", children: "All details" }), _jsx("button", { className: "btn ghost", onClick: onClose, "aria-label": "Close", children: "\u2715" })] }), _jsx("nav", { className: "flow-steps", "aria-label": "Steps", children: steps.map((s, i) => (_jsxs("button", { type: "button", className: i === at ? "on" : i < at ? "done" : "", disabled: i > at && isOpen(draft), onClick: () => go(s), children: [_jsx("span", { children: i < at ? "✓" : i + 1 }), " ", STEP_LABEL[s]] }, s))) }), _jsxs("div", { className: "flow-body", children: [step === "canva" && _jsx(CanvaStep, { ...props, go: go }), step === "idea" && _jsx(IdeaStep, { ...props }), step === "heading" && _jsx(HeadingStep, { ...props }), step === "shots" && _jsx(ShotsStep, { ...props }), step === "media" && _jsx(MediaStep, { ...props }), step === "broll" && _jsx(BrollStep, { ...props }), step === "music" && _jsx(MusicStep, { ...props }), step === "words" && _jsx(WordsStep, { ...props }), step === "time" && _jsx(TimeStep, { ...props }), step === "preview" && _jsx(PreviewStep, { ...props, onClose: onClose })] }), at > 0 && (_jsx("div", { className: "flow-back", children: _jsxs("button", { type: "button", className: "btn ghost small", onClick: () => go(steps[at - 1]), children: ["\u2039 Back to ", STEP_LABEL[steps[at - 1]].toLowerCase()] }) }))] })] }));
}
function CanvaStep({ slot, save, go }) {
    const [browsing, setBrowsing] = useState(false);
    if (browsing) {
        return (_jsx(CanvaBrowser, { slot: slot, save: save, onCancel: () => setBrowsing(false), onPulled: (design, media) => {
                const grid = slot.format === "post" || slot.format === "carousel";
                go("heading", {
                    media,
                    canvaDesign: { id: design.id, title: design.title, pages: design.pages ?? media.length },
                    ideaId: slot.ideaId || `canva:${design.id}`,
                    title: slot.title || design.title,
                    format: grid ? (media.length > 1 ? "carousel" : "post") : slot.format,
                    status: "media",
                });
            } }));
    }
    return (_jsxs("div", { className: "flow-card flow-question", children: [_jsxs("p", { className: "flow-lead", children: ["Today's post suggestion is a ", _jsx("b", { children: kindLabel(slot) }), "."] }), _jsxs("h3", { children: ["Do you want to fetch a ", kindLabel(slot), " design from Canva?"] }), slot.canvaDesign && _jsxs("p", { className: "hint", children: ["Already pulled in: ", slot.canvaDesign.title, "."] }), _jsxs("div", { className: "flow-nav", children: [_jsx("button", { type: "button", className: "btn primary", onClick: () => setBrowsing(true), children: "Yes, choose a design" }), _jsxs("button", { type: "button", className: "btn", onClick: () => go(slot.ideaId && !slot.canvaDesign ? "shots" : "idea", slot.canvaDesign ? { canvaDesign: undefined, media: [], ideaId: "", title: "" } : {}), children: ["No, suggest ", kindLabel(slot), " ideas"] })] })] }));
}
const PAGE = 10;
/**
 * Ten ideas at a time from the brain (suggest.ts: the idea bank, the Drive
 * playbook's weekly theme and the events calendar), with ideas used within
 * 8 weeks left out. Typing what you're after puts matching ideas first.
 */
function IdeaStep({ slot, cal, events, save, next }) {
    const [query, setQuery] = useState("");
    const [asked, setAsked] = useState("");
    const [seen, setSeen] = useState([]);
    const [editing, setEditing] = useState(!!slot.ideaId);
    const recent = useMemo(() => cal.slots.filter((s) => s.id !== slot.id && s.ideaId && s.date >= addDays(slot.date, -56) && s.date <= addDays(slot.date, 56)).map((s) => s.ideaId), [cal.slots, slot.id, slot.date]);
    const run = (shown) => suggestIdeas({ date: slot.date, formats: formatsFor(slot.format), bank: cal.ideas, events, count: PAGE, exclude: [...recent, ...shown], seed: slot.id });
    const out = useMemo(() => {
        const r = run(seen);
        return r.ideas.length ? r : run([]);
    }, [slot.date, slot.format, cal.ideas, events, recent, seen]); // eslint-disable-line react-hooks/exhaustive-deps
    const matches = useMemo(() => (asked ? rankIdeas(slot, cal.ideas, cal.slots, asked).filter((r) => r.matched).slice(0, PAGE) : []), [asked, cal.ideas]); // eslint-disable-line react-hooks/exhaustive-deps
    const list = [
        ...matches.map((m) => ({ idea: m.idea, reason: `About "${asked}"`, matched: true })),
        ...out.ideas.filter((i) => !matches.some((m) => m.idea.id === i.id)).map(({ reason, eventId: _e, ...idea }) => ({ idea, reason })),
    ].slice(0, PAGE + matches.length);
    const choose = (idea) => {
        save(applyIdea(slot, idea));
        setEditing(true);
    };
    const ownIdea = () => {
        save({ ideaId: `own-${crypto.randomUUID().slice(0, 8)}`, title: query || "", prompt: "", shots: [], caption: "", hashtags: [], cta: "" });
        setEditing(true);
    };
    if (editing && slot.ideaId) {
        return (_jsxs("div", { className: "flow-card", children: [_jsx("h3", { children: "Your idea" }), _jsx("p", { className: "hint", children: "Change anything so it sounds like you." }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "f-title", children: "Heading" }), _jsx("input", { id: "f-title", type: "text", value: slot.title, onChange: (e) => save({ title: e.target.value }) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "f-prompt", children: "What it's about" }), _jsx("textarea", { id: "f-prompt", style: { minHeight: 80 }, value: slot.prompt, onChange: (e) => save({ prompt: e.target.value }) })] }), _jsxs("div", { className: "chips", children: [_jsx("span", { className: "chip", title: "The kind of content, used to keep each week varied", children: slot.pillar }), slot.product && _jsx("span", { className: "chip", children: slot.product })] }), _jsxs("div", { className: "flow-nav", children: [_jsx("button", { type: "button", className: "btn primary", disabled: !slot.title.trim(), onClick: () => next(), children: "Next: shot list" }), _jsx("button", { type: "button", className: "btn", onClick: () => setEditing(false), children: "Pick a different idea" })] })] }));
    }
    return (_jsxs("div", { className: "flow-card", children: [_jsxs("h3", { children: [kindLabel(slot)[0].toUpperCase() + kindLabel(slot).slice(1), " ideas for ", dateLabel(slot)] }), _jsxs("p", { className: "hint", children: [_jsxs("b", { children: ["This week: ", out.theme.name, "."] }), " ", out.theme.focus] }), out.tasks.map((t) => (_jsxs("p", { className: "ym-task", children: ["\u2691 ", t] }, t))), _jsxs("form", { className: "idea-ask", onSubmit: (e) => {
                    e.preventDefault();
                    setAsked(query.trim());
                }, children: [_jsx("input", { type: "search", placeholder: "Ideas about\u2026 (for example: summer table, gifting, olive placemats)", value: query, onChange: (e) => setQuery(e.target.value) }), _jsx("button", { type: "submit", className: "btn", children: "Suggest" })] }), asked && (_jsxs("p", { className: "hint", children: [matches.length ? `${matches.length} idea${matches.length === 1 ? "" : "s"} about "${asked}" first.` : `Nothing in the idea bank about "${asked}" yet.`, " ", _jsx("button", { type: "button", className: "linkish", onClick: () => save({ askClaude: true, notes: `Suggest 10 new ${kindLabel(slot)} ideas about: ${asked}` }), disabled: slot.askClaude, children: slot.askClaude ? `✓ Asked. Claude will add 10 ideas to this list ${nextClaudeRun()}.` : "Ask Claude for fresh ideas about this" })] })), _jsx("div", { className: "idea-list", children: list.map(({ idea, reason, matched }) => (_jsxs("button", { type: "button", className: `idea-card ${matched ? "match" : ""}`, onClick: () => choose(idea), children: [_jsx("b", { children: idea.title }), _jsx("span", { children: idea.prompt }), _jsxs("span", { className: "chips", children: [_jsx("span", { className: "chip", children: idea.pillar }), idea.product && _jsx("span", { className: "chip", children: idea.product }), idea.format === "carousel" && _jsx("span", { className: "chip", children: "Carousel" })] }), _jsx("span", { className: "hint", children: reason })] }, idea.id))) }), _jsxs("div", { className: "flow-nav", children: [_jsxs("button", { type: "button", className: "btn", onClick: () => setSeen((s) => [...s, ...out.ideas.map((i) => i.id)]), children: ["Suggest ", PAGE, " other ideas"] }), _jsx("button", { type: "button", className: "btn ghost", onClick: ownIdea, children: "Write my own idea" })] })] }));
}
/** After a Canva design: just the heading and a line on what it's about. */
function HeadingStep({ slot, save, next }) {
    return (_jsxs("div", { className: "flow-card", children: [_jsx("h3", { children: "Name this post" }), _jsx("p", { className: "hint", children: "The heading is for the calendar; the caption comes later." }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "f-title", children: "Idea heading" }), _jsx("input", { id: "f-title", type: "text", value: slot.title, onChange: (e) => save({ title: e.target.value }) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "f-prompt", children: "What it's about (optional, helps the caption and music suggestions)" }), _jsx("textarea", { id: "f-prompt", style: { minHeight: 70 }, value: slot.prompt, onChange: (e) => save({ prompt: e.target.value }) })] }), _jsx("div", { className: "flow-nav", children: _jsx("button", { type: "button", className: "btn primary", disabled: !slot.title.trim(), onClick: () => next(), children: "Next: music" }) })] }));
}
function ShotsStep({ slot, save, next }) {
    const chosen = new Set(slot.shotsChosen ?? slot.shots.map((_, i) => i));
    const [extra, setExtra] = useState("");
    const toggle = (i) => {
        const n = new Set(chosen);
        if (n.has(i))
            n.delete(i);
        else
            n.add(i);
        save({ shotsChosen: [...n].sort((a, b) => a - b) });
    };
    const add = () => {
        if (!extra.trim())
            return;
        save({ shots: [...slot.shots, extra.trim()], shotsChosen: [...chosen, slot.shots.length] });
        setExtra("");
    };
    return (_jsxs("div", { className: "flow-card", children: [_jsx("h3", { children: "Shot list" }), _jsx("p", { className: "hint", children: "Tick the shots to include. The media suggestions in the next step look for these." }), _jsx("ul", { className: "shots big", children: slot.shots.map((s, i) => (_jsxs("li", { children: [_jsx("input", { type: "checkbox", id: `fs-${i}`, checked: chosen.has(i), onChange: () => toggle(i) }), _jsx("input", { type: "text", "aria-label": `Shot ${i + 1}`, value: s, onChange: (e) => save({ shots: slot.shots.map((x, j) => (j === i ? e.target.value : x)) }) })] }, i))) }), _jsxs("form", { className: "idea-ask", onSubmit: (e) => {
                    e.preventDefault();
                    add();
                }, children: [_jsx("input", { type: "text", placeholder: "Add a shot of your own", value: extra, onChange: (e) => setExtra(e.target.value) }), _jsx("button", { type: "submit", className: "btn", children: "Add" })] }), _jsx("div", { className: "flow-nav", children: _jsx("button", { type: "button", className: "btn primary", disabled: !chosen.size && !!slot.shots.length, onClick: () => next(), children: "Next: suggested media" }) })] }));
}
