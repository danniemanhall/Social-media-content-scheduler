import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useThumbUrl } from "./Thumb";
import { FORMAT_LABEL, STATUS_LABEL } from "../lib/brand";
export function kindOf(slot) {
    return slot.format === "post" || slot.format === "carousel" ? "grid" : slot.format;
}
/** What an open slot asks for: "Story", "Reel" or "Grid post". */
export function needed(slot) {
    return kindOf(slot) === "grid" ? "Grid post" : FORMAT_LABEL[slot.format];
}
export function Tile({ slot, onOpen, draggable }) {
    const thumb = useThumbUrl(slot.media.find((m) => m.thumbnail));
    const onDragStart = (e) => {
        e.dataTransfer.setData("text/slot-id", slot.id);
        e.dataTransfer.effectAllowed = "move";
    };
    return (_jsxs("button", { type: "button", className: `tile ${kindOf(slot)} ${slot.ideaId ? "" : "open"}`, onClick: () => onOpen(slot), draggable: draggable, onDragStart: draggable ? onDragStart : undefined, title: slot.ideaId ? `${FORMAT_LABEL[slot.format]} · ${slot.title}` : `Click to make this ${needed(slot).toLowerCase()}`, children: [thumb && _jsx("span", { className: "thumb", style: { backgroundImage: `url("${thumb}")` } }), _jsxs("span", { className: "body", children: [_jsxs("span", { className: "fmt", children: [FORMAT_LABEL[slot.format], " \u00B7 ", slot.time, " ", slot.locked && _jsx("span", { className: "lock", "aria-label": "locked", children: "\uD83D\uDD12" }), slot.askClaude && _jsx("span", { className: "ask", title: "Waiting for Claude", children: "\u2726" })] }), _jsx("span", { className: "title", children: slot.ideaId ? slot.title : `${needed(slot)} needed` }), slot.ideaId ? (_jsx("span", { className: `status ${slot.status}`, children: STATUS_LABEL[slot.status] })) : (_jsx("span", { className: "status open", children: "Click to start" })), slot.music === "instagram" && slot.song && slot.status !== "posted" && _jsxs("span", { className: "hand", title: "Posted by hand with this Instagram song", children: ["\u266B ", slot.song.title] })] })] }));
}
