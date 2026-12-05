import { useEffect, useMemo } from "react";
import { DayCell } from "../components/DayCell";
import { isCreated } from "../lib/planner";
import { GridPreview } from "../components/GridPreview";
import { addDays, shortDate, todayISO, weekStart } from "../lib/dates";
import type { Calendar } from "../lib/useCalendar";
import type { Slot } from "../lib/types";
import { KIND_LABEL, lastDay, occurrences, type BrandEvent } from "../lib/events";

const WEEKS = 4;

export function Overview({ cal, events = [], onOpen, onYear, onCalendar }: { cal: Calendar; events?: BrandEvent[]; onOpen: (s: Slot) => void; onYear?: () => void; onCalendar?: () => void }) {
  const today = todayISO();
  const start = weekStart(today);
  const end = addDays(start, 7 * WEEKS - 1);

  useEffect(() => {
    void cal.ensureRange(start, end);
  }, [start, end, cal.ensureRange]);

  const comingUp = useMemo(() => {
    const horizon = addDays(today, 60);
    return occurrences(events, today, horizon).filter((e) => lastDay(e) >= today && (e.start <= horizon || (e.submitBy ?? "9999") <= horizon)).slice(0, 6);
  }, [events, today]);
  const occ = useMemo(() => occurrences(events, start, end), [events, start, end]);
  const upcoming = useMemo(() => cal.slots.filter((s) => s.date >= start && s.date <= end), [cal.slots, start, end]);
  // Only posts that have been made or started: empty slots and untouched ideas live on the Calendar page.
  const created = useMemo(
    () => upcoming.filter(isCreated).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    [upcoming],
  );
  const soon = addDays(today, 3);
  const stats = {
    needMedia: upcoming.filter((s) => s.date >= today && s.date <= soon && s.status === "idea").length,
    review: upcoming.filter((s) => s.status === "review").length,
    ready: upcoming.filter((s) => s.status === "approved" || s.status === "scheduled").length,
    claude: upcoming.filter((s) => s.askClaude).length,
  };

  return (
    <div className="layout">
      <div>
        <div className="stats">
          <div className="stat"><div className="n">{stats.needMedia}</div><div className="l">Need photos or video in the next 3 days</div></div>
          <div className="stat"><div className="n">{stats.review}</div><div className="l">Waiting for Carli's approval</div></div>
          <div className="stat"><div className="n">{stats.ready}</div><div className="l">Approved and ready</div></div>
          <div className="stat"><div className="n">{stats.claude}</div><div className="l">Marked "Ask Claude"</div></div>
        </div>

        {comingUp.length > 0 && (
          <section className="coming-up">
            <div className="section-head">
              <h3>Coming up in the next 60 days</h3>
              <span className="spacer" />
              {onYear && <button className="btn small" onClick={onYear}>See the whole year</button>}
            </div>
            <div className="coming-list">
              {comingUp.map((e) => (
                <div key={e.id} className="coming-item">
                  <span className={`ym-swatch ev-${e.kind}`} />
                  <div>
                    <b>{e.title}</b>
                    <div className="ym-when">{shortDate(e.start)}{lastDay(e) !== e.start && ` to ${shortDate(lastDay(e))}`} · {KIND_LABEL[e.kind]}</div>
                    {e.submitBy && e.submitBy >= today && <div className="ym-task">⚑ Submit the deal by {shortDate(e.submitBy)}</div>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="section-head">
          <h3>Your posts</h3>
          <span className="hint">The next {WEEKS} weeks. Empty slots and ideas are on the Calendar.</span>
          <span className="spacer" />
          {onCalendar && <button className="btn small" onClick={onCalendar}>Open the calendar</button>}
        </div>
        {created.length === 0 && (
          <div className="empty-posts">
            No posts made yet for the next {WEEKS} weeks.{" "}
            {onCalendar && <button className="linkish" onClick={onCalendar}>Start one on the Calendar</button>}
          </div>
        )}
        {Array.from({ length: WEEKS }, (_, w) => {
          const ws = addDays(start, 7 * w);
          const we = addDays(ws, 6);
          return (
            <section className="week" key={ws}>
              <h3 className="week-title">
                {w === 0 ? "This week" : w === 1 ? "Next week" : `Week of ${shortDate(ws)}`} · {shortDate(ws)} to {shortDate(we)}
              </h3>
              <div className="days">
                {Array.from({ length: 7 }, (_, d) => {
                  const date = addDays(ws, d);
                  return (
                    <DayCell
                      key={date}
                      date={date}
                      slots={created.filter((s) => s.date === date)}
                      onOpen={onOpen}
                      events={occ.filter((e) => e.start <= date && lastDay(e) >= date)}
                      deadlines={occ.filter((e) => e.submitBy === date)}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <aside className="ig" aria-label="Instagram grid preview">
        <div className="ig-head">
          <img className="ig-avatar" src="/apple-touch-icon.png" alt="" />
          <div>
            <b>roopip</b>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>Grid preview</div>
          </div>
        </div>
        <GridPreview slots={cal.slots} onOpen={onOpen} />
        <p className="ig-note">Grid posts and reels from ready for approval onwards (dashed until Carli approves), newest top-left in the order they go out, the way your profile will show them. Check the colours flow and no two neighbours look the same.</p>
      </aside>
    </div>
  );
}
