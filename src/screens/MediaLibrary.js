import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { DriveBrowser } from "../components/DriveBrowser";
import { Thumb } from "../components/Thumb";
import { brandFit, FIT_WARN } from "../lib/brandFit";
import { useDriveConnected } from "../lib/useDrive";
function when(iso) {
    return new Date(iso).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
export function MediaLibrary({ lib }) {
    const connected = useDriveConnected();
    const items = lib.index?.items ?? [];
    const checked = items.filter((m) => lib.looks[m.id]);
    const offBrand = useMemo(() => checked
        .map((m) => ({ m, fit: brandFit(lib.looks[m.id]) }))
        .filter((x) => x.fit.score < FIT_WARN)
        .sort((a, b) => a.fit.score - b.fit.score), 
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lib.index, lib.looks]);
    return (_jsxs("div", { children: [_jsxs("div", { className: "section-head", children: [_jsx("h2", { children: "Media library" }), _jsxs("span", { className: "hint", children: ["Straight from Roopip's Google Drive. Add new shoots to these folders and they show up here. Change the folders under ", _jsx("b", { children: "Brand & ideas" }), "."] })] }), _jsxs("div", { className: "banner", style: { display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }, children: [_jsx("div", { style: { flex: 1, minWidth: 220 }, children: lib.progress ??
                            (lib.index
                                ? `${items.length} photos and clips in ${lib.folders.length} folders, ${checked.length} colour-checked. Last scanned ${when(lib.index.at)}.`
                                : "Scan the media folders so the app can suggest media for each post and check it against the brand.") }), _jsx("button", { className: "btn small primary", disabled: !!lib.progress || !connected, title: connected ? "" : "Connect Google Drive below first", onClick: () => void lib.refresh(), children: lib.index ? "Scan again" : "Scan folders" })] }), lib.error && _jsx("div", { className: "banner error", children: lib.error }), offBrand.length > 0 && (_jsxs("details", { className: "section", style: { marginBottom: 16 }, children: [_jsxs("summary", { children: [_jsxs("b", { children: [offBrand.length, " files may not suit the Roopip look"] }), " ", _jsx("span", { className: "hint", children: "(they're still usable, just suggested last)" })] }), _jsx("div", { className: "lib-grid", style: { marginTop: 10 }, children: offBrand.slice(0, 40).map(({ m, fit }) => (_jsxs("a", { className: "lib-item", href: m.link, target: "_blank", rel: "noopener noreferrer", title: fit.reasons.join(" "), children: [_jsx(Thumb, { media: m, className: "img" }), _jsx("div", { className: "name", children: m.name }), _jsx("div", { className: "name bad", style: { whiteSpace: "normal" }, children: fit.reasons[0] })] }, m.id))) })] })), _jsx(DriveBrowser, { roots: lib.folders, library: lib.index?.items, onConnected: () => !lib.index && void lib.refresh() })] }));
}
