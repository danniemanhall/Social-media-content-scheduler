import { useEffect, useMemo, useState } from "react";
import { addDays, dayName, shortDate, todayISO, weekStart } from "../lib/dates";
import { FORMAT_LABEL, STATUS_LABEL } from "../lib/brand";
import { KIND_LABEL, lastDay, occurrences, type BrandEvent } from "../lib/events";
import { CARDS, cleanCards, dashboardKey, DEFAULT_CARDS, rhythmForWeek, toSaved, type CardId, type Route } from "../lib/dashboard";
import type { Calendar } from "../lib/useCalendar";
import type { Store } from "../lib/store";
import type { Slot } from "../lib/types";
import type { Braindump } from "../lib/useBraindump";
import { columnOf, planningDay, planningMonday } from "../lib/braindump";
import { AREAS } from "../lib/areas";

interface Props {
  bd: Braindump;
  cal: Calendar;
  events: BrandEvent[];
  store: Store;
  email: string | null;
  go: (r: Route) => void;
  onOpen: (s: Slot) => void;
}

/** The landing page: one snapshot card per department, chosen and ordered by each person. */
export function Home({ bd, cal, events, store, email, go, onOpen }: Props) {
  const today = todayISO();
  const ws = weekStart(today);
  const we = addDays(ws, 6);
  const key = dashboardKey(email);
  const [cards, setCards] = useState<CardId[] | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let live = true;
    store
      .getSetting<unknown>(key)
      .then((v) => live && setCards(cleanCards(v)))
      .catch(() => live && setCards(DEFAULT_CARDS));
    return () => {
      live = false;
    };
  }, [store, key]);

  useEffect(() => {
    void cal.ensureRange(ws, addDays(ws, 13));
  }, [ws, cal.ensureRange]);

  const save = (next: CardId[]) => {
    setCards(next);
    void store.setSetting(key, toSaved(next)).catch(() => undefined);
  };
  const toggle = (id: CardId) => cards && save(cards.includes(id) ? cards.filter((c) => c !== id) : [...cards, id]);
  const move = (id: CardId, by: number) => {
    if (!cards) return;
    const i = cards.indexOf(id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= cards.length) return;
    const next = [...cards];
    [next[i], next[j]] = [next[j], next[i]];
    save(next);
  };

  const week = useMemo(() => cal.slots.filter((s) => s.date >= ws && s.date <= we).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), [cal.slots, ws, we]);
  const soon = addDays(today, 3);
  const stats = {
    needMedia: cal.slots.filter((s) => s.date >= today && s.date <= soon && s.status === "idea").length,
    review: cal.slots.filter((s) => s.date >= today && s.status === "review").length,
    ready: week.filter((s) => s.status === "approved" || s.status === "scheduled").length,
    posted: week.filter((s) => s.status === "posted").length,
  };
  const comingUp = useMemo(() => occurrences(events, today, addDays(today, 45)).filter((e) => lastDay(e) >= today).slice(0, 5), [events, today]);
  const rhythm = useMemo(() => rhythmForWeek(ws), [ws]);
  const plan = useMemo(() => {
    const day = planningDay(today);
    const live = bd.notes.map((n) => ({ n, c: columnOf(n, planningMonday(today), today) })).filter((x) => x.c);
    return {
      day,
      today: live.filter((x) => x.c!.col === day).map((x) => x.n).sort((a, b) => Number(!!a.done) - Number(!!b.done) || a.order - b.order),
      dump: live.filter((x) => x.c!.col === "dump").length,
      week: live.filter((x) => x.c!.col !== "dump" && !x.n.done).length,
      // Weekly notes ticked off today have gone back to the braindump; still show the tick.
      repeatsDone: (bd.done[day.slice(0, 4)] ?? []).filter((e) => !e.undone && e.day === day && !bd.notes.some((n) => n.id === e.noteId && n.done && !n.deleted && n.day === day)),
      doneWeek: (bd.done[today.slice(0, 4)] ?? []).filter((e) => !e.undone && weekStart(e.day) === ws).length,
    };
  }, [bd.notes, bd.done, ws, today]);

  const hour = Number(new Intl.DateTimeFormat("en-ZA", { hour: "numeric", hour12: false, timeZone: "Africa/Johannesburg" }).format(new Date()));
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const social = (tab: Route["tab"]) => () => go({ dept: "social", tab });

  const render = (id: CardId) => {
    switch (id) {
      case "social-stats":
        return (
          <Card id={id} title="Social media" action="Open" onAction={social("overview")}>
            <div className="snap-stats">
              <Stat n={stats.needMedia} l="need photos or video in the next 3 days" warn={stats.needMedia > 0} />
              <Stat n={stats.review} l="waiting for approval" />
              <Stat n={stats.ready} l="approved this week" />
              <Stat n={stats.posted} l="posted this week" />
            </div>
          </Card>
        );
      case "social-week":
        return (
          <Card id={id} title="This week's posts" action="Calendar" onAction={social("calendar")}>
            {week.length === 0 ? (
              <p className="muted">Nothing planned this week yet.</p>
            ) : (
              <ul className="snap-list">
                {week.map((s) => (
                  <li key={s.id}>
                    <button className="linkish" onClick={() => onOpen(s)}>
                      <span className="when">{dayName(s.date).slice(0, 3)} {s.time}</span>
                      <span className="what">{s.title || "Open slot"}</span>
                      <span className={`pill tiny st-${s.status}`}>{FORMAT_LABEL[s.format]} · {STATUS_LABEL[s.status]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      case "coming-up":
        return (
          <Card id={id} title="Campaigns and sales coming up" action="Year ahead" onAction={social("year")}>
            {comingUp.length === 0 ? (
              <p className="muted">Nothing in the next 45 days.</p>
            ) : (
              <ul className="snap-list">
                {comingUp.map((e) => (
                  <li key={e.id + e.start}>
                    <span className={`ym-swatch ev-${e.kind}`} />
                    <span className="what"><b>{e.title}</b> · {KIND_LABEL[e.kind]}</span>
                    <span className="when">{shortDate(e.start)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      case "plan":
        return (
          <Card id={id} title={plan.day === today ? "Today's plan" : "Monday's plan"} action="Braindump" onAction={() => go({ dept: "planner", tab: "overview" })}>
            {plan.today.length === 0 && plan.repeatsDone.length === 0 ? (
              <p className="muted">Nothing planned yet. Drag notes onto {plan.day === today ? "today" : "Monday"} on the braindump board.</p>
            ) : (
              <ul className="snap-list">
                {plan.today.map((n) => (
                  <li key={n.id} className={n.done ? "past" : undefined}>
                    <button className="plan-tick" aria-label={n.done ? "Mark not done" : "Mark done"} onClick={() => bd.toggleDone(n.id)}>
                      {n.done ? "✓" : ""}
                    </button>
                    <span className="what" style={n.done ? { textDecoration: "line-through" } : undefined}>{n.text}</span>
                    <span className={`area-chip tiny a-${n.area}`}>{AREAS.find((a) => a.id === n.area)?.short}</span>
                  </li>
                ))}
                {plan.repeatsDone.map((e) => (
                  <li key={e.id} className="past">
                    <span className="plan-tick">✓</span>
                    <span className="what" style={{ textDecoration: "line-through" }}>{e.text}</span>
                    <span className={`area-chip tiny a-${e.area}`}>{AREAS.find((a) => a.id === e.area)?.short}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="muted small">{plan.doneWeek} done this week · {plan.week} still to do {plan.day === today ? "this" : "next"} week · {plan.dump} in the braindump</p>
          </Card>
        );
      case "rhythm":
        return (
          <Card id={id} title="This week's rhythm" action="Braindump" onAction={() => go({ dept: "planner", tab: "overview" })}>
            <ul className="snap-list">
              {rhythm.map((r) => (
                <li key={r.date + r.title} className={r.date < today ? "past" : r.date === today ? "today" : undefined}>
                  <span className="when">{dayName(r.date).slice(0, 3)} {shortDate(r.date)}</span>
                  <span className={`area-dot a-${r.area}`} />
                  <span className="what"><b>{r.title}</b>{r.note && <span className="muted"> · {r.note}</span>}</span>
                </li>
              ))}
            </ul>
          </Card>
        );
      default:
        return null;
    }
  };

  function Card({ id, title, action, onAction, children }: { id: CardId; title: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
    return (
      <section className="snap" style={{ "--tone": `var(--${CARDS.find((c) => c.id === id)?.tone ?? "sand"})` } as React.CSSProperties}>
        <div className="snap-head">
          <span className="snap-dot" aria-hidden="true" />
          <h3>{title}</h3>
          <span className="spacer" />
          {editing ? (
            <>
              <button className="btn small" aria-label="Move earlier" onClick={() => move(id, -1)}>↑</button>
              <button className="btn small" aria-label="Move later" onClick={() => move(id, 1)}>↓</button>
              <button className="btn small" onClick={() => toggle(id)}>Hide</button>
            </>
          ) : (
            action && onAction && <button className="btn small" onClick={onAction}>{action} →</button>
          )}
        </div>
        {children}
      </section>
    );
  }

  return (
    <div className="home">
      <div className="hero">
        <div>
          <div className="hero-date">{new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Johannesburg" }).format(new Date())}</div>
          <h1>{hello}{firstName(email) && `, ${firstName(email)}`}</h1>
          <div className="hero-sub">Here's how Roopip is doing this week, {shortDate(ws)} to {shortDate(we)}.</div>
        </div>
        <span className="spacer" />
        <button className="btn" onClick={() => setEditing((e) => !e)}>{editing ? "Done" : "Choose what I see"}</button>
      </div>

      {editing && cards && (
        <div className="snap-picker">
          {CARDS.map((c) => (
            <label key={c.id} className={c.soon ? "soon" : undefined}>
              <input type="checkbox" disabled={c.soon} checked={cards.includes(c.id)} onChange={() => toggle(c.id)} />
              {c.label}
              {c.soon && <span className="muted"> (coming soon)</span>}
            </label>
          ))}
        </div>
      )}

      {!cards ? (
        <p className="muted">Loading…</p>
      ) : cards.length === 0 ? (
        <p className="muted">No cards chosen. Use "Choose what I see" to add some.</p>
      ) : (
        <div className="snap-grid">{cards.map((c) => <div key={c}>{render(c)}</div>)}</div>
      )}
    </div>
  );
}

/** "daniel@…" → "Daniel". Only for a friendly greeting. */
function firstName(email: string | null): string {
  const n = (email ?? "").split("@")[0].split(/[._-]/)[0];
  return n.length > 1 ? n[0].toUpperCase() + n.slice(1) : "";
}

function Stat({ n, l, warn }: { n: number; l: string; warn?: boolean }) {
  return (
    <div className={`snap-stat${warn ? " warn" : ""}`}>
      <div className="n">{n}</div>
      <div className="l">{l}</div>
    </div>
  );
}

export function ComingSoon({ label, text, tone }: { label: string; text: string; tone: string }) {
  return (
    <div className="coming-soon" style={{ "--tone": `var(--${tone})` } as React.CSSProperties}>
      <h1>{label}</h1>
      <p>{text}</p>
      <p className="muted">This department is planned for a later phase. Nothing here yet.</p>
    </div>
  );
}
