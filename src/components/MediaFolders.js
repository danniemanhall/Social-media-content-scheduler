import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { folderIdFrom, isGooglePhotosLink } from "../lib/mediaIndex";
/** The Drive folders the app draws media suggestions from. */
export function MediaFolders({ lib }) {
    const [link, setLink] = useState("");
    const [name, setName] = useState("");
    const [msg, setMsg] = useState(null);
    const add = async () => {
        setMsg(null);
        if (isGooglePhotosLink(link)) {
            return setMsg("Google Photos albums can't be linked: since 2025 Google no longer lets apps read albums. Save the photos into a Google Drive folder and add that folder instead.");
        }
        const id = folderIdFrom(link);
        if (!id)
            return setMsg("Paste a Google Drive folder link (it has /folders/ in it).");
        if (lib.folders.some((f) => f.id === id))
            return setMsg("That folder is already on the list.");
        await lib.setFolders([...lib.folders, { id, name: name.trim() || "New folder" }]);
        setLink("");
        setName("");
        setMsg("Added. Click Scan again on the Media tab to pick up its files.");
    };
    return (_jsxs("div", { className: "card", children: [_jsx("h3", { children: "Media folders" }), _jsx("p", { style: { margin: "8px 0", fontSize: 14, color: "var(--muted)" }, children: "Media suggestions come from these Google Drive folders and everything inside them. New files show up after the next scan on the Media tab." }), _jsx("ul", { style: { paddingLeft: 18 }, children: lib.folders.map((f) => (_jsxs("li", { children: [_jsx("a", { href: `https://drive.google.com/drive/folders/${f.id}`, target: "_blank", rel: "noopener noreferrer", children: f.name }), " ", lib.folders.length > 1 && (_jsx("button", { className: "btn ghost small", onClick: () => void lib.setFolders(lib.folders.filter((x) => x.id !== f.id)), "aria-label": `Remove ${f.name}`, children: "Remove" }))] }, f.id))) }), _jsxs("div", { className: "canva-form", children: [_jsx("input", { type: "url", placeholder: "Drive folder link", value: link, onChange: (e) => setLink(e.target.value) }), _jsx("input", { type: "text", placeholder: "Name, e.g. Christmas shoot", value: name, onChange: (e) => setName(e.target.value) }), _jsx("button", { className: "btn small", onClick: () => void add(), children: "Add folder" })] }), msg && _jsx("p", { style: { fontSize: 14, margin: "6px 0 0" }, children: msg })] }));
}
