import { useEffect, useRef, useState } from "react";
import { SlotDrawer } from "./components/SlotDrawer";
import { openStore, whoAmI, type Store } from "./lib/store";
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
import type { Slot } from "./lib/types";
import { Home, ComingSoon } from "./screens/Home";
import { BraindumpScreen } from "./screens/BraindumpScreen";
import { useBraindump } from "./lib/useBraindump";
import { DEPTS, parseRoute, routeHash, SOCIAL_TABS, type Route, type SocialTab } from "./lib/dashboard";

export default function App() {
  const [store, setStore] = useState<Store | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    void openStore().then(setStore);
    void whoAmI().then(setEmail);
  }, []);
  if (!store) return <main><p>Loading…</p></main>;
  return <Shell store={store} email={email} />;
}

function Shell({ store, email }: { store: Store; email: string | null }) {
  const cal = useCalendar(store);
  const lib = useMediaLibrary(store);
  const ev = useEvents(store);
  const bd = useBraindump(store, email);
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash));
  const tab = route.tab;
  const setTab = (t: SocialTab) => setRoute({ dept: "social", tab: t });
  const [menuOpen, setMenuOpen] = useState(false);
  const go = (r: Route) => {
    setRoute(r);
    setMenuOpen(false);
    window.scrollTo(0, 0);
  };
  const [openId, setOpenId] = useState<string | null>(null);
  // Posts open in the guided steps; ones made before the steps open with every field on one page.
  const [details, setDetails] = useState(false);
  const open = (s: Slot) => {
    setOpenId(s.id);
    setDetails(!s.step && !!s.ideaId);
  };
  const openSlot = openId ? cal.byId[openId] : undefined;
  const close = () => setOpenId(null);

  const firstRoute = useRef(true);
  useEffect(() => {
    const h = routeHash(route);
    // The first visit tidies the address (old #calendar links become #social/calendar) without adding a Back step.
    if (firstRoute.current) history.replaceState(null, "", h);
    else if (location.hash !== h) history.pushState(null, "", h);
    firstRoute.current = false;
  }, [route]);
  useEffect(() => {
    const onPop = () => setRoute(parseRoute(location.hash));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const dept = DEPTS.find((d) => d.id === route.dept)!;

  return (
    <div className="app">
      <aside className={`sidenav${menuOpen ? " open" : ""}`} aria-label="Departments">
        <div className="brand">
          <img className="logo" src="/roopip-logo.png" alt="Roopip" width="140" height="31" />
          <span className="sub">Business dashboard</span>
        </div>
        <nav>
          {DEPTS.map((d) => (
            <button key={d.id} data-dept={d.id} style={{ "--tone": `var(--${d.tone})` } as React.CSSProperties} aria-current={route.dept === d.id ? "page" : undefined} onClick={() => go({ dept: d.id, tab: d.id === "social" ? tab : "overview" })}>
              <span className="ico" aria-hidden="true">{d.icon}</span>
              <span>{d.label}</span>
              {d.soon && <span className="soon-dot" title="Coming soon">soon</span>}
            </button>
          ))}
        </nav>
        <div className="sidenav-foot">
          {store.mode === "device" ? (
            <span className="pill warn" title="The shared database isn't connected, so changes are saved in this browser only.">Saved on this device only</span>
          ) : (
            <span className="pill">Shared</span>
          )}
          {email && <span className="who">{email}</span>}
        </div>
      </aside>
      {menuOpen && <div className="sidenav-scrim" onClick={() => setMenuOpen(false)} />}
      <div className="app-main">
        <header className="app-header" style={{ "--tone": `var(--${dept.tone})` } as React.CSSProperties}>
          <button className="menu-btn" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>☰</button>
          <h2 className="dept-title">{dept.label}</h2>
          {route.dept === "social" && (
            <nav className="tabs">
              {SOCIAL_TABS.map((t) => (
                <button key={t.id} aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </nav>
          )}
        </header>
        <main>
          {cal.error && <div className="banner error">{cal.error}</div>}
          <HandPostReminders slots={cal.slots} onOpen={open} />
          {route.dept === "planner" && <BraindumpScreen bd={bd} />}
          {route.dept === "home" && <Home bd={bd} cal={cal} events={ev.visible} store={store} email={email} go={go} onOpen={open} />}
          {route.dept === "social" && (
            <>
              {tab === "overview" && <Overview cal={cal} events={ev.visible} onOpen={open} onYear={() => setTab("year")} onCalendar={() => setTab("calendar")} />}
              {tab === "year" && <YearScreen cal={cal} ev={ev} store={store} onOpen={open} />}
              {tab === "calendar" && <CalendarScreen cal={cal} ev={ev} onOpen={open} />}
              {tab === "brief" && <BriefScreen cal={cal} store={store} />}
              {tab === "media" && <MediaLibrary lib={lib} />}
              {tab === "brand" && <BrandScreen ideas={cal.ideas} lib={lib} />}
            </>
          )}
          {dept.soon && <ComingSoon tone={dept.tone} label={dept.label} text={dept.soon} />}
        </main>
      </div>
      {openSlot &&
        (details ? (
          <SlotDrawer slot={openSlot} cal={cal} lib={lib} events={ev.visible} onClose={close} onGuided={() => setDetails(false)} />
        ) : (
          <PostFlow slot={openSlot} cal={cal} lib={lib} events={ev.visible} onClose={close} onDetails={() => setDetails(true)} />
        ))}
    </div>
  );
}
