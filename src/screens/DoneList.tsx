import { useEffect, useMemo, useState } from "react";
import { addDays, dayName, shortDate, todayISO, weekStart } from "../lib/dates";
import { AREAS } from "../lib/areas";
import { doneByWeek, doneCsv } from "../lib/braindump";
import type { Braindump } from "../lib/useBraindump";

/** Everything ticked off on the braindump, by year and week: for looking back, reporting and accountability. */
export function DoneList({ bd }: { bd: Braindump }) {
  const today = todayISO();
  const thisYear = Number(today.slice(0, 4));
  const [year, setYear] = useState(String(thisYear));
  const [area, setArea] = useState<string | null>(null);
  const { loadYear } = bd;
  useEffect(() => {
    void loadYear(year);
  }, [year, loadYear]);

  const all = useMemo(() => (bd.done[year] ?? []).filter((e) => !e.undone), [bd.done, year]);
  const entries = area ? all.filter((e) => e.area === area) : all;
  const weeks = useMemo(() => doneByWeek(entries), [entries]);
  const thisWeek = all.filter((e) => weekStart(e.day) === weekStart(today)).length;
  const weeksWithDone = new Set(all.map((e) => weekStart(e.day))).size;
  const byArea = AREAS.map((a) => ({ ...a, n: all.filter((e) => e.area === a.id).length })).filter((a) => a.n);
  const max = Math.max(1, ...byArea.map((a) => a.n));

  const download = () => {
    const blob = new Blob([doneCsv(entries)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `roopip-done-${year}${area ? `-${area}` : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="done">
      <div className="done-head">
        <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year">
          {[thisYear, thisYear - 1, thisYear - 2].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <span className="spacer" />
        <button className="btn small" onClick={download} disabled={!entries.length}>
          Download as spreadsheet (CSV)
        </button>
      </div>

      <div className="done-stats">
        <div className="snap-stat a-sales" style={{ "--tone": "var(--area-sales)" } as React.CSSProperties}>
          <div className="n">{all.length}</div>
          <div className="l">done in {year}</div>
        </div>
        {year === String(thisYear) && (
          <div className="snap-stat" style={{ "--tone": "var(--area-social)" } as React.CSSProperties}>
            <div className="n">{thisWeek}</div>
            <div className="l">done this week</div>
          </div>
        )}
        <div className="snap-stat" style={{ "--tone": "var(--area-stock)" } as React.CSSProperties}>
          <div className="n">{weeksWithDone ? Math.round(all.length / weeksWithDone) : 0}</div>
          <div className="l">a week on average</div>
        </div>
        <div className="done-bars">
          {byArea.length === 0 && <p className="muted">Tick notes off on the board and they'll show up here.</p>}
          {byArea.map((a) => (
            <button key={a.id} className={`done-bar a-${a.id}${area && area !== a.id ? " dim" : ""}`} aria-pressed={area === a.id} onClick={() => setArea((x) => (x === a.id ? null : a.id))}>
              <span className="lbl">{a.short}</span>
              <span className="track">
                <span className="fill" style={{ width: `${(a.n / max) * 100}%` }} />
              </span>
              <b>{a.n}</b>
            </button>
          ))}
        </div>
      </div>

      {weeks.map(({ monday, items }) => (
        <section key={monday} className="done-week">
          <h3>
            {monday === weekStart(today) ? "This week" : `Week of ${shortDate(monday)}`}
            <span className="muted"> · {shortDate(monday)} to {shortDate(addDays(monday, 6))} · {items.length} done</span>
          </h3>
          <ul>
            {items.map((e) => (
              <li key={e.id}>
                <span className="when">{dayName(e.day).slice(0, 3)} {shortDate(e.day)}</span>
                <span className={`area-dot a-${e.area}`} />
                <span className="what">{e.text}</span>
                {e.by && <span className="muted by">{e.by.split("@")[0]}</span>}
                <button className="done-remove" aria-label={`Remove "${e.text}" from the done list`} title="Ticked by mistake? Remove it from the done list" onClick={() => bd.removeDone(e)}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
