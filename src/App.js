import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { SlotDrawer } from "./components/SlotDrawer";
import { openStore, whoAmI } from "./lib/store";
import { useCalendar } from "./lib/useCalendar";
import { useMediaLibrary } from "./lib/mediaIndex";
import { BrandScreen } from "./screens/BrandScreen";
import { CalendarScreen } from "./screens/CalendarScreen";
import { MediaLibrary } from "./screens/MediaLibrary";
import { Overview } from "./screens/Overview";
import { YearScreen } from "./screens/YearScreen";
import { BriefScreen } from "./screens/BriefScreen";
import { useEvents } from "./lib/useEvents";
import { PostFlow } from "./components/flow/PostFlow";
import { HandPostReminders } from "./components/HandPostReminders";
import { Home, ComingSoon } from "./screens/Home";
import { BraindumpScreen } from "./screens/BraindumpScreen";
import { useBraindump } from "./lib/useBraindump";
import { DEPTS, parseRoute, routeHash, SOCIAL_TABS } from "./lib/dashboard";
export default function App() {
    const [store, setStore] = useState(null);
    const [email, setEmail] = useState(null);
    useEffect(() => {
        void openStore().then(setStore);
        void whoAmI().then(setEmail);
    }, []);
    if (!store)
        return _jsx("main", { children: _jsx("p", { children: "Loading\u2026" }) });
    return _jsx(Shell, { store: store, email: email });
}
function Shell({ store, email }) {
    const cal = useCalendar(store);
    const lib = useMediaLibrary(store);
    const ev = useEvents(store);
    const bd = useBraindump(store, email);
    const [route, setRoute] = useState(() => parseRoute(location.hash));
    const tab = route.tab;
    const setTab = (t) => setRoute({ dept: "social", tab: t });
    const [menuOpen, setMenuOpen] = useState(false);
    const go = (r) => {
        setRoute(r);
        setMenuOpen(false);
        window.scrollTo(0, 0);
    };
    const [openId, setOpenId] = useState(null);
    // Posts open in the guided steps; ones made before the steps open with every field on one page.
    const [details, setDetails] = useState(false);
    const open = (s) => {
        setOpenId(s.id);
        setDetails(!s.step && !!s.ideaId);
    };
    const openSlot = openId ? cal.byId[openId] : undefined;
    const close = () => setOpenId(null);
    const firstRoute = useRef(true);
    useEffect(() => {
        const h = routeHash(route);
        // The first visit tidies the address (old #calendar links become #social/calendar) without adding a Back step.
        if (firstRoute.current)
            history.replaceState(null, "", h);
        else if (location.hash !== h)
            history.pushState(null, "", h);
        firstRoute.current = false;
    }, [route]);
    useEffect(() => {
        const onPop = () => setRoute(parseRoute(location.hash));
        window.addEventListener("popstate", onPop);
        return () => window.removeEventListener("popstate", onPop);
    }, []);
    const dept = DEPTS.find((d) => d.id === route.dept);
    return (_jsxs("div", { className: "app", children: [_jsxs("aside", { className: `sidenav${menuOpen ? " open" : ""}`, "aria-label": "Departments", children: [_jsxs("div", { className: "brand", children: [_jsx("img", { className: "logo", src: "/roopip-logo.png", alt: "Roopip", width: "140", height: "31" }), _jsx("span", { className: "sub", children: "Business dashboard" })] }), _jsx("nav", { children: DEPTS.map((d) => (_jsxs("button", { "data-dept": d.id, style: { "--tone": `var(--${d.tone})` }, "aria-current": route.dept === d.id ? "page" : undefined, onClick: () => go({ dept: d.id, tab: d.id === "social" ? tab : "overview" }), children: [_jsx("span", { className: "ico", "aria-hidden": "true", children: d.icon }), _jsx("span", { children: d.label }), d.soon && _jsx("span", { className: "soon-dot", title: "Coming soon", children: "soon" })] }, d.id))) }), _jsxs("div", { className: "sidenav-foot", children: [store.mode === "device" ? (_jsx("span", { className: "pill warn", title: "The shared database isn't connected, so changes are saved in this browser only.", children: "Saved on this device only" })) : (_jsx("span", { className: "pill", children: "Shared" })), email && _jsx("span", { className: "who", children: email })] })] }), menuOpen && _jsx("div", { className: "sidenav-scrim", onClick: () => setMenuOpen(false) }), _jsxs("div", { className: "app-main", children: [_jsxs("header", { className: "app-header", style: { "--tone": `var(--${dept.tone})` }, children: [_jsx("button", { className: "menu-btn", "aria-label": "Menu", "aria-expanded": menuOpen, onClick: () => setMenuOpen((o) => !o), children: "\u2630" }), _jsx("h2", { className: "dept-title", children: dept.label }), route.dept === "social" && (_jsx("nav", { className: "tabs", children: SOCIAL_TABS.map((t) => (_jsx("button", { "aria-current": tab === t.id ? "page" : undefined, onClick: () => setTab(t.id), children: t.label }, t.id))) }))] }), _jsxs("main", { children: [cal.error && _jsx("div", { className: "banner error", children: cal.error }), _jsx(HandPostReminders, { slots: cal.slots, onOpen: open }), route.dept === "planner" && _jsx(BraindumpScreen, { bd: bd }), route.dept === "home" && _jsx(Home, { bd: bd, cal: cal, events: ev.visible, store: store, email: email, go: go, onOpen: open }), route.dept === "social" && (_jsxs(_Fragment, { children: [tab === "overview" && _jsx(Overview, { cal: cal, events: ev.visible, onOpen: open, onYear: () => setTab("year"), onCalendar: () => setTab("calendar") }), tab === "year" && _jsx(YearScreen, { cal: cal, ev: ev, store: store, onOpen: open }), tab === "calendar" && _jsx(CalendarScreen, { cal: cal, ev: ev, onOpen: open }), tab === "brief" && _jsx(BriefScreen, { cal: cal, store: store }), tab === "media" && _jsx(MediaLibrary, { lib: lib }), tab === "brand" && _jsx(BrandScreen, { ideas: cal.ideas, lib: lib })] })), dept.soon && _jsx(ComingSoon, { tone: dept.tone, label: dept.label, text: dept.soon })] })] }), openSlot &&
                (details ? (_jsx(SlotDrawer, { slot: openSlot, cal: cal, lib: lib, events: ev.visible, onClose: close, onGuided: () => setDetails(false) })) : (_jsx(PostFlow, { slot: openSlot, cal: cal, lib: lib, events: ev.visible, onClose: close, onDetails: () => setDetails(true) })))] }));
}
