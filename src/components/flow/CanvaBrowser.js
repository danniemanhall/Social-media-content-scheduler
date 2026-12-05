import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { canvaStatus, connectCanva, listDesigns, pullDesign, shapeNote } from "../../lib/canva";
import { CanvaPanel } from "../CanvaPanel";
import { FORMAT_LABEL } from "../../lib/brand";
const kindWord = (s) => (s.format === "post" || s.format === "carousel" ? "grid post" : FORMAT_LABEL[s.format].toLowerCase());
/**
 * Roopip's Canva designs, newest first, to pick one for the post. Clicking a
 * design asks "Do you want to pull in this design?"; yes exports it at the
 * post's size and saves it to Drive.
 */
export function CanvaBrowser({ slot, save, onPulled, onCancel, }) {
    const [status, setStatus] = useState(null);
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [designs, setDesigns] = useState([]);
    const [more, setMore] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [picked, setPicked] = useState(null);
    const [asVideo, setAsVideo] = useState(slot.format === "reel");
    const [step, setStep] = useState(null);
    useEffect(() => void canvaStatus().then(setStatus), []);
    const load = async (q, cont) => {
        setLoading(true);
        setError(null);
        try {
            const r = await listDesigns(q, cont);
            setDesigns((d) => (cont ? [...d, ...r.designs] : r.designs));
            setMore(r.continuation);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
            if (String(e).includes("isn't connected"))
                setStatus((s) => (s ? { ...s, connected: false } : s));
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        if (status?.connected)
            void load(search);
    }, [status?.connected, search]);
    const connect = async () => {
        setError(null);
        try {
            await connectCanva();
            setStatus(await canvaStatus());
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
    };
    const pull = async () => {
        if (!picked)
            return;
        setError(null);
        try {
            const media = await pullDesign(picked, slot, asVideo, setStep);
            onPulled(picked, media);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setStep(null);
        }
    };
    if (!status)
        return _jsx("p", { className: "hint", children: "Checking the Canva connection\u2026" });
    if (!status.configured) {
        return (_jsxs("div", { className: "flow-card", children: [_jsxs("p", { children: ["The Canva browser isn't switched on yet. It needs a one-time setup in Canva's developer portal (about 10 minutes; steps in ", _jsx("code", { children: "docs/canva-setup.md" }), ")."] }), _jsx("p", { className: "hint", children: "Until then, paste the design's link here and Claude exports it on its next run." }), _jsx(CanvaPanel, { slot: slot, save: save }), _jsx("div", { className: "flow-nav", children: _jsx("button", { type: "button", className: "btn", onClick: onCancel, children: "Cancel" }) })] }));
    }
    if (!status.connected) {
        return (_jsxs("div", { className: "flow-card", children: [_jsx("p", { children: "Connect Roopip's Canva account once, and everyone can pick designs from it here." }), _jsx("button", { type: "button", className: "btn primary", onClick: connect, children: "Connect Canva" }), " ", _jsx("button", { type: "button", className: "btn", onClick: onCancel, children: "Cancel" }), error && _jsx("div", { className: "bad", children: error })] }));
    }
    if (picked) {
        const shape = shapeNote(picked, slot.format);
        return (_jsxs("div", { className: "flow-card canva-confirm", children: [picked.thumbnail && _jsx("img", { src: picked.thumbnail, alt: picked.title }), _jsxs("div", { children: [_jsx("h3", { children: "Do you want to pull in this design?" }), _jsxs("p", { children: [_jsx("b", { children: picked.title }), picked.pages && picked.pages > 1 ? ` · ${picked.pages} pages, each one a ${slot.format === "story" ? "story frame" : "carousel photo"}` : ""] }), shape && _jsx("div", { className: shape.ok ? "ok" : "warnText", children: shape.text }), (slot.format === "story" || slot.format === "reel") && (_jsxs("label", { className: "toggle", children: [_jsx("input", { type: "checkbox", checked: asVideo, onChange: (e) => setAsVideo(e.target.checked) }), " It's animated or has video, so bring it in as a video"] })), _jsxs("div", { className: "flow-nav", children: [_jsx("button", { type: "button", className: "btn primary", onClick: pull, disabled: !!step, children: step ?? "Yes, pull it in" }), _jsx("button", { type: "button", className: "btn", onClick: () => setPicked(null), disabled: !!step, children: "Cancel" })] }), error && _jsx("div", { className: "bad", children: error })] })] }));
    }
    return (_jsxs("div", { className: "flow-card", children: [_jsxs("form", { className: "canva-search", onSubmit: (e) => {
                    e.preventDefault();
                    setSearch(query.trim());
                }, children: [_jsx("input", { type: "search", placeholder: "Search Roopip's Canva designs", value: query, onChange: (e) => setQuery(e.target.value) }), _jsx("button", { type: "submit", className: "btn", children: "Search" }), _jsx("span", { className: "hint", children: status.name ? `Connected as ${status.name}` : "Connected" })] }), error && _jsx("div", { className: "bad", children: error }), _jsx("div", { className: "canva-grid", children: designs.map((d) => {
                    const shape = shapeNote(d, slot.format);
                    return (_jsxs("button", { type: "button", className: "canva-design", onClick: () => setPicked(d), title: d.title, children: [_jsx("span", { className: "canva-thumb", children: d.thumbnail ? _jsx("img", { src: d.thumbnail, alt: "", loading: "lazy" }) : "No preview" }), _jsx("span", { className: "name", children: d.title }), _jsxs("span", { className: `hint ${shape && !shape.ok ? "warnText" : ""}`, children: [d.pages && d.pages > 1 ? `${d.pages} pages · ` : "", shape ? (shape.ok ? `Fits a ${kindWord(slot)}` : "Different shape") : ""] })] }, d.id));
                }) }), loading && _jsx("p", { className: "hint", children: "Loading designs\u2026" }), !loading && !designs.length && !error && _jsxs("p", { className: "hint", children: ["No designs found", search ? ` for "${search}"` : "", "."] }), _jsxs("div", { className: "flow-nav", children: [more && (_jsx("button", { type: "button", className: "btn", onClick: () => load(search, more), disabled: loading, children: "Show more designs" })), _jsx("button", { type: "button", className: "btn", onClick: onCancel, children: "Cancel" })] })] }));
}
