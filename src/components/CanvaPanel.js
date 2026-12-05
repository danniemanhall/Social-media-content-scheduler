import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { CANVA_FOLDER, connectDrive, saveToAppFolder } from "../lib/drive";
/** Instagram and Facebook's current sizes. Grid posts are 4:5 portrait. */
export const CANVA_SIZES = {
    story: { label: "Story", width: 1080, height: 1920, note: "9:16, exported as JPG" },
    grid: { label: "Grid post", width: 1080, height: 1350, note: "4:5 portrait, exported as JPG" },
    reel: { label: "Reel", width: 1080, height: 1920, note: "9:16, exported as MP4" },
};
export function defaultCanvaSize(slot) {
    return slot.format === "story" ? "story" : slot.format === "reel" ? "reel" : "grid";
}
/** Opens a blank Canva design at exactly the right size. */
export function newCanvaDesignUrl(size) {
    const s = CANVA_SIZES[size];
    return `https://www.canva.com/design?create=true&width=${s.width}&height=${s.height}&units=px`;
}
export function isCanvaLink(s) {
    return /^https:\/\/(www\.)?canva\.(com|link)\//i.test(s.trim());
}
const RUNS = "07:17, 12:17 or 20:17";
export function CanvaPanel({ slot, save }) {
    const req = slot.canva;
    const [link, setLink] = useState(req?.link ?? "");
    const [size, setSize] = useState(req?.size ?? defaultCanvaSize(slot));
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState(null);
    const request = () => {
        setError(null);
        if (!isCanvaLink(link))
            return setError("Paste the design's Canva link (Share, then Copy link).");
        save({ canva: { link: link.trim(), size, requestedAt: new Date().toISOString(), status: "requested" } });
    };
    const addToPost = async () => {
        if (!req?.files?.length)
            return;
        setError(null);
        setBusy("Connecting Google Drive…");
        try {
            await connectDrive();
            const added = [];
            for (const [i, f] of req.files.entries()) {
                setBusy(`Saving page ${i + 1} of ${req.files.length} to Drive…`);
                const res = await fetch(`/api/canva-file?url=${encodeURIComponent(f.url)}`);
                if (res.status === 410) {
                    save({ canva: { ...req, status: "requested", files: undefined, error: "The Canva download links expired, so Claude will export it again on the next run." } });
                    return;
                }
                if (!res.ok)
                    throw new Error((await res.json().catch(() => ({}))).error ?? `Download failed (${res.status})`);
                const blob = await res.blob();
                const video = f.type === "video";
                const name = `${slot.date} ${slot.title.slice(0, 40)}${req.files.length > 1 ? ` ${i + 1}` : ""}.${video ? "mp4" : "jpg"}`.replace(/[\\/:*?"<>|]/g, "-");
                const { isFolder: _f, ...ref } = await saveToAppFolder(CANVA_FOLDER, name, blob, video ? "video/mp4" : "image/jpeg");
                added.push(ref);
            }
            const media = [...slot.media.filter((m) => !added.some((a) => a.id === m.id)), ...added];
            save({ media, canva: { ...req, status: "added", addedAt: new Date().toISOString(), error: undefined } });
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setBusy(null);
        }
    };
    return (_jsxs("div", { className: "canva", children: [_jsxs("div", { className: "canva-new", children: [_jsx("span", { className: "hint", children: "New design at the right size:" }), Object.keys(CANVA_SIZES).map((k) => (_jsx("a", { className: "btn small", href: newCanvaDesignUrl(k), target: "_blank", rel: "noopener noreferrer", title: `${CANVA_SIZES[k].width} × ${CANVA_SIZES[k].height}`, children: CANVA_SIZES[k].label }, k)))] }), !req || req.status === "failed" || req.status === "added" ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "canva-form", children: [_jsx("input", { type: "url", placeholder: "Paste a Canva design link", value: link, onChange: (e) => setLink(e.target.value) }), _jsx("select", { value: size, onChange: (e) => setSize(e.target.value), "aria-label": "Size", children: Object.keys(CANVA_SIZES).map((k) => (_jsxs("option", { value: k, children: [CANVA_SIZES[k].label, " ", CANVA_SIZES[k].width, "\u00D7", CANVA_SIZES[k].height] }, k))) }), _jsx("button", { type: "button", className: "btn small primary", onClick: request, children: req?.status === "added" ? "Fetch again" : "Fetch from Canva" })] }), _jsxs("div", { className: "hint", children: [CANVA_SIZES[size].note, ". Claude exports it on the next run (", RUNS, ") and it's ready to add here."] }), req?.status === "added" && _jsx("div", { className: "ok", children: "Added to this post from Canva." }), req?.status === "failed" && _jsxs("div", { className: "bad", children: ["Canva export failed: ", req.error] })] })) : req.status === "requested" ? (_jsxs("div", { children: [_jsxs("div", { children: ["Waiting for Claude to export this at ", CANVA_SIZES[req.size].label.toLowerCase(), " size (", CANVA_SIZES[req.size].width, "\u00D7", CANVA_SIZES[req.size].height, "). Next run: ", RUNS, "."] }), req.error && _jsx("div", { className: "hint", children: req.error }), _jsx("button", { type: "button", className: "btn ghost small", onClick: () => save({ canva: undefined }), children: "Cancel" })] })) : (_jsxs("div", { children: [_jsxs("div", { className: "ok", children: ["Ready: ", req.files?.length ?? 0, " ", req.files?.length === 1 ? "file" : "files", " exported at ", CANVA_SIZES[req.size].width, "\u00D7", CANVA_SIZES[req.size].height, "."] }), _jsx("button", { type: "button", className: "btn small primary", disabled: !!busy, onClick: addToPost, children: busy ?? "Add to post" }), " ", _jsxs("span", { className: "hint", children: ["Saved to the \"", CANVA_FOLDER, "\" folder in Drive."] })] })), error && _jsx("div", { className: "bad", children: error })] }));
}
