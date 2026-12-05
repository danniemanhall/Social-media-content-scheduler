import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { DriveBrowser } from "./DriveBrowser";
export function MediaPicker({ onPick, onClose, lib }) {
    return (_jsxs(_Fragment, { children: [_jsx("div", { className: "scrim", style: { zIndex: 30 }, onClick: onClose }), _jsxs("div", { className: "drawer", style: { zIndex: 31, width: "min(900px, 100vw)" }, role: "dialog", "aria-label": "Choose from Drive", children: [_jsxs("header", { children: [_jsx("h2", { style: { flex: 1 }, children: "Choose from Drive" }), _jsx("button", { className: "btn ghost", onClick: onClose, "aria-label": "Close", children: "\u2715" })] }), _jsx(DriveBrowser, { roots: lib.folders, library: lib.index?.items, onPick: (items) => onPick(items.map(({ isFolder: _f, ...ref }) => { const { path: _p, ...clean } = ref; return clean; })) })] })] }));
}
