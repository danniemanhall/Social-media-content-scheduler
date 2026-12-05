import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useState } from "react";
import { useDriveConnected } from "../lib/useDrive";
import { DEFAULT_FOLDERS } from "../lib/mediaIndex";
import { Thumb } from "./Thumb";
import { connectDrive, disconnectDrive, driveAccount, driveConfigured, driveIsShared, listFolder } from "../lib/drive";
export function DriveBrowser({ onPick, roots, onConnected, library }) {
    const ROOTS = roots?.length ? roots : DEFAULT_FOLDERS;
    const connected = useDriveConnected();
    const [path, setPath] = useState([ROOTS[0]]);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [selected, setSelected] = useState({});
    const [query, setQuery] = useState("");
    const q = query.trim().toLowerCase();
    const found = q && library ? library.filter((m) => `${m.path ?? ""} ${m.name}`.toLowerCase().includes(q)).slice(0, 120) : null;
    const folder = path[path.length - 1];
    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setItems(await listFolder(folder.id));
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setLoading(false);
        }
    }, [folder.id]);
    useEffect(() => {
        if (connected)
            void load();
    }, [connected, load]);
    if (!driveConfigured) {
        return (_jsxs("div", { className: "banner", children: ["Google Drive isn't connected to the app yet. Once the Google sign-in key is added (see the setup guide in the README), this shows the Product Photos and Brand Assets folders. For now, use ", _jsx("b", { children: "Upload" }), " on a post to add files from this device."] }));
    }
    if (!connected) {
        return (_jsxs("div", { className: "banner", children: [_jsxs("p", { style: { margin: "0 0 10px" }, children: ["Sign in with ", _jsx("b", { children: "carli@roopip.co.za" }), ", the Google account that owns Roopip's Drive folders, and tick both Google Drive boxes.", driveIsShared() && " You only need to do this once: Drive then stays connected for everyone until someone clicks Sign out of Drive."] }), _jsx("button", { className: "btn primary", onClick: () => connectDrive().then(() => onConnected?.(), (e) => setError(String(e.message ?? e))), children: "Connect Google Drive" }), error && _jsx("p", { style: { color: "var(--danger)" }, children: error })] }));
    }
    const toggle = (it) => setSelected((s) => {
        const next = { ...s };
        if (next[it.id])
            delete next[it.id];
        else
            next[it.id] = it;
        return next;
    });
    return (_jsxs("div", { children: [_jsxs("div", { className: "crumbs", children: [ROOTS.map((r) => (_jsx("button", { className: "btn small", "aria-pressed": path[0].id === r.id, onClick: () => setPath([r]), style: path[0].id === r.id ? { background: "var(--espresso)", color: "var(--ivory)" } : undefined, children: r.name }, r.id))), _jsx("span", { className: "spacer" }), _jsx("span", { className: "hint", style: { fontSize: 12 }, children: driveAccount() ? `Drive: ${driveAccount()}` : "" }), _jsx("button", { className: "btn small", title: driveIsShared() ? "Signs Roopip's Drive out of the app for everyone, until someone connects again" : "Sign out of Google Drive here and pick a different Google account", onClick: () => {
                            setItems([]);
                            void disconnectDrive();
                        }, children: "Sign out of Drive" }), onPick && (_jsxs("button", { className: "btn primary small", disabled: !Object.keys(selected).length, onClick: () => onPick(Object.values(selected)), children: ["Use ", Object.keys(selected).length || "", " selected"] }))] }), library && library.length > 0 && (_jsx("input", { type: "search", className: "drive-search", placeholder: `Search all ${ROOTS.length} media folders by name, e.g. packaging, box, table`, value: query, onChange: (e) => setQuery(e.target.value) })), !found && path.length > 1 && (_jsxs("div", { className: "crumbs path", children: [_jsx("button", { className: "btn ghost small", onClick: () => setPath(path.slice(0, -1)), children: "\u2039 Back" }), path.map((p, i) => (_jsxs("span", { children: [i > 0 && " / ", _jsx("button", { onClick: () => setPath(path.slice(0, i + 1)), children: p.name })] }, p.id)))] })), error && _jsx("div", { className: "banner error", children: error }), found ? (found.length === 0 ? (_jsxs("p", { style: { color: "var(--muted)" }, children: ["No files in the media folders have \"", query.trim(), "\" in their name or folder."] })) : (_jsx("div", { className: "lib-grid", children: found.map((m) => (_jsxs("button", { className: "lib-item", onClick: () => (onPick ? toggle({ ...m, isFolder: false }) : m.link && window.open(m.link, "_blank", "noopener")), style: selected[m.id] ? { outline: "3px solid var(--caramel)" } : undefined, title: `${m.path ?? ""}/${m.name}`, children: [_jsx(Thumb, { media: m, className: "mthumb img" }), _jsxs("div", { className: "name", children: [m.mimeType.startsWith("video/") ? "▶ " : "", m.name, _jsx("div", { className: "hint", style: { fontSize: 11 }, children: m.path })] })] }, m.id))) }))) : loading ? (_jsx("p", { children: "Loading\u2026" })) : items.length === 0 ? (_jsx("p", { style: { color: "var(--muted)" }, children: "Nothing here yet." })) : (_jsx("div", { className: "lib-grid", children: items.map((it) => it.isFolder ? (_jsxs("button", { className: "lib-item", onClick: () => setPath([...path, { id: it.id, name: it.name }]), children: [_jsx("div", { className: "img", children: "\uD83D\uDCC1" }), _jsx("div", { className: "name", children: it.name })] }, it.id)) : (_jsxs("button", { className: "lib-item", onClick: () => (onPick ? toggle(it) : it.link && window.open(it.link, "_blank", "noopener")), style: selected[it.id] ? { outline: "3px solid var(--caramel)" } : undefined, children: [_jsx("div", { className: "img", style: { backgroundImage: it.thumbnail ? `url("${it.thumbnail}")` : undefined }, children: !it.thumbnail && (it.mimeType.startsWith("video/") ? "▶" : "◻") }), _jsxs("div", { className: "name", title: it.name, children: [it.mimeType.startsWith("video/") ? "▶ " : "", it.name] })] }, it.id))) }))] }));
}
