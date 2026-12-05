import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useMemo } from "react";
import { PHASE_LABEL } from "../lib/events";
import { GRID_RULES } from "../lib/playbook";
import { suggestIdeas } from "../lib/suggest";
/**
 * What the brain says about this post's day: the doc's theme for the week,
 * events and sales coming up, deal deadlines, and a few event ideas to use.
 */
export function EventBrief({ slot, events, bank, onUse }) {
    const formats = slot.format === "post" || slot.format === "carousel" ? ["post", "carousel"] : [slot.format];
    const out = useMemo(() => suggestIdeas({ date: slot.date, formats: [...formats], bank, events, count: 6, exclude: [slot.ideaId] }), 
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slot.date, slot.format, slot.ideaId, bank, events]);
    const eventIdeas = out.ideas.filter((i) => i.eventId).slice(0, 3);
    const rule = GRID_RULES[Math.abs(hash(slot.id)) % GRID_RULES.length];
    return (_jsxs("div", { className: "event-brief", role: "note", children: [_jsxs("div", { className: "label", children: ["This week: ", out.theme.name] }), _jsx("p", { children: out.theme.focus }), out.tasks.map((t) => _jsxs("p", { className: "ym-task", children: ["\u2691 ", t] }, t)), out.moments.filter((m) => m.phase !== "submit").slice(0, 2).map((m) => (_jsxs("p", { children: [_jsx("span", { className: `ym-swatch ev-${m.event.kind}` }), " ", _jsx("b", { children: m.event.title }), " \u00B7 ", PHASE_LABEL[m.phase], m.daysToStart > 0 && ` (in ${m.daysToStart} day${m.daysToStart === 1 ? "" : "s"})`] }, m.event.id + m.phase))), eventIdeas.length > 0 && (_jsx("div", { className: "brief-ideas", children: eventIdeas.map((i) => (_jsxs("button", { type: "button", className: "btn small", onClick: () => onUse(i), title: i.prompt, children: ["Use: ", i.title] }, i.id))) })), _jsxs("p", { className: "hint-text", children: [_jsxs("b", { children: [rule.title, ":"] }), " ", rule.rule] })] }));
}
function hash(s) {
    let h = 0;
    for (const c of s)
        h = (h * 31 + c.charCodeAt(0)) | 0;
    return h;
}
