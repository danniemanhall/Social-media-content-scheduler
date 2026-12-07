import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, dayName, shortDate, todayISO, weekStart } from "../lib/dates";
import { AREAS, areaLabel, guessArea, type AreaId } from "../lib/areas";
import { columnOf, newNote, placeNote, planningMonday, weekDays, type Note } from "../lib/braindump";
import { DoneList } from "./DoneList";
import { rhythmForWeek } from "../lib/dashboard";
import type { Braindump } from "../lib/useBraindump";

const DRAG_TYPE = "text/x-roopip-note";

/** A Trello-style board: dump every thought as a sticky note, then drag notes onto Monday to Friday. */
export function BraindumpScreen({ bd }: { bd: Braindump }) {
  const today = todayISO();
  const [monday, setMonday] = useState(() => planningMonday(today));
  const days = weekDays(monday);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState<AreaId | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<{ col: string; index: number } | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [undo, setUndo] = useState<Note | null>(null);
  const [view, setView] = useState<"board" | "done">("board");
  const [cheer, setCheer] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const openNote = openId ? bd.notes.find((n) => n.id === openId && !n.deleted) : undefined;
  const cheerTimer = useRef<number>();
  const tick = (n: Note) => {
    bd.toggleDone(n.id);
    if (!n.done) {
      setCheer(`Nice! "${n.text}" is on your done list.`);
      window.clearTimeout(cheerTimer.current);
      cheerTimer.current = window.setTimeout(() => setCheer(null), 3500);
    }
  };
  const doneThisYear = bd.done[today.slice(0, 4)] ?? [];
  /** Ticked-off tasks for a day whose note has since gone back to the braindump or been cleared: still shown, crossed out. */
  const repeatsDoneOn = (day: string) =>
    doneThisYear.filter((e) => !e.undone && e.day === day && !bd.notes.some((n) => n.id === e.noteId && n.done && !n.deleted && n.day === day));
  const remove = (n: Note) => {
    bd.update(n.id, { deleted: true });
    setUndo(n);
  };

  const guess = draft.trim() ? guessArea(draft, bd.brain) : null;

  const columns = useMemo(() => {
    const cols: Record<string, { note: Note; carried?: boolean }[]> = { dump: [] };
    for (const d of days) cols[d] = [];
    for (const n of bd.notes) {
      const c = columnOf(n, monday, today);
      if (c) cols[c.col].push({ note: n, carried: c.carried });
    }
    for (const k of Object.keys(cols)) cols[k].sort((a, b) => Number(!!a.note.done) - Number(!!b.note.done) || a.note.order - b.note.order);
    return cols;
  }, [bd.notes, monday, today, days.join()]);

  const rhythm = useMemo(() => rhythmForWeek(monday), [monday]);

  const add = () => {
    // One thought per line, so a whole list can be pasted in at once.
    const lines = draft.split("\n").map((l) => l.replace(/^\s*[-•*\d.)]+\s*/, "").trim()).filter(Boolean);
    if (!lines.length) return;
    const base = Date.now();
    bd.save(lines.map((l, i) => ({ ...newNote(l, guessArea(l, bd.brain).area), order: -(base + lines.length - i) })));
    setDraft("");
    inputRef.current?.focus();
  };

  const drop = (col: string, index: number) => {
    if (dragId) bd.save(placeNote(bd.notes, dragId, col, index));
    setDragId(null);
    setOver(null);
  };

  const onColDragOver = (e: React.DragEvent, col: string) => {
    if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    // Work out where among the notes the pointer is.
    const cards = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("[data-note]")].filter((el) => el.dataset.note !== dragId);
    let index = cards.length;
    for (let i = 0; i < cards.length; i++) {
      const r = cards[i].getBoundingClientRect();
      if (e.clientY < r.top + r.height / 2) {
        index = i;
        break;
      }
    }
    if (over?.col !== col || over.index !== index) setOver({ col, index });
  };

  const counts = useMemo(() => {
    const c: Partial<Record<AreaId, number>> = {};
    for (const k of Object.keys(columns)) for (const { note } of columns[k]) if (!note.done) c[note.area] = (c[note.area] ?? 0) + 1;
    return c;
  }, [columns]);

  const renderCol = (col: string, title: React.ReactNode, sub?: React.ReactNode) => {
    const items = columns[col] ?? [];
    const shown = items.filter(({ note }) => !filter || note.area === filter);
    const dropAt = over?.col === col ? over.index : -1;
    return (
      <section
        className={`bd-col${col === "dump" ? " dump" : ""}${col === today ? " today" : ""}${over?.col === col ? " over" : ""}`}
        onDragOver={(e) => onColDragOver(e, col)}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
        onDrop={(e) => {
          e.preventDefault();
          drop(col, over?.col === col ? over.index : items.length);
        }}
      >
        <header className="bd-col-head">
          <div>{title}</div>
          {sub}
        </header>
        {col !== "dump" &&
          rhythm
            .filter((r) => r.date === col)
            .map((r) => (
              <div key={r.title} className="bd-rhythm" style={{ "--tone": `var(--area-${r.area})` } as React.CSSProperties} title={r.note}>
                ↻ {r.title}
              </div>
            ))}
        <div className="bd-notes">
          {shown.map(({ note, carried }, i) => (
            <div key={note.id}>
              {dropAt === i && <div className="bd-drop-line" />}
              <Sticky
                note={note}
                carried={carried}
                days={days}
                dragging={dragId === note.id}
                onDragStart={(e) => {
                  e.dataTransfer.setData(DRAG_TYPE, note.id);
                  e.dataTransfer.effectAllowed = "move";
                  setDragId(note.id);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setOver(null);
                }}
                bd={bd}
                onDelete={remove}
                onTick={tick}
                onOpen={() => setOpenId(note.id)}
              />
            </div>
          ))}
          {dropAt >= shown.length && <div className="bd-drop-line" />}
          {col !== "dump" &&
            repeatsDoneOn(col).map((e) => (
              <div key={e.id} className={`bd-done-ghost a-${e.area}`} title="Done. This note has gone back to the braindump or been cleared, and it's on your done list.">
                ✓ {e.text}
              </div>
            ))}
          {shown.length === 0 && (col === "dump" || !repeatsDoneOn(col).length) && <div className="bd-empty">{col === "dump" ? "Nothing here. Dump a thought above." : "Drag notes here"}</div>}
        </div>
      </section>
    );
  };

  return (
    <div className="bd">
      <div className="bd-capture">
        <textarea
          ref={inputRef}
          rows={draft.includes("\n") ? 4 : 1}
          placeholder="Dump a thought and press Enter (or paste a list)"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              add();
            }
          }}
          onPaste={(e) => {
            const t = e.clipboardData.getData("text");
            if (t.includes("\n")) {
              e.preventDefault();
              setDraft((d) => (d ? `${d}\n${t}` : t).trim());
            }
          }}
        />
        {guess && !draft.includes("\n") && (
          <span className={`bd-guess area-chip a-${guess.area}`} title="The brain's guess. You can change it on the note.">
            {guess.sure ? "" : "maybe "}
            {areaLabel(guess.area)}
          </span>
        )}
        <button className="btn primary" onClick={add} disabled={!draft.trim()}>
          Add
        </button>
      </div>

      <div className="seg bd-views">
        <button aria-pressed={view === "board"} onClick={() => setView("board")}>Board</button>
        <button aria-pressed={view === "done"} onClick={() => setView("done")}>
          Done list{doneThisYear.filter((e) => !e.undone).length ? ` · ${doneThisYear.filter((e) => !e.undone).length}` : ""}
        </button>
      </div>
      {cheer && <div className="bd-cheer">✓ {cheer}</div>}
      {view === "done" ? (
        <DoneList bd={bd} />
      ) : (
      <>
      <div className="bd-toolbar">
        <div className="bd-legend">
          {AREAS.filter((a) => a.id !== "other" || counts.other).map((a) => (
            <button
              key={a.id}
              className={`area-chip a-${a.id}${filter && filter !== a.id ? " dim" : ""}`}
              aria-pressed={filter === a.id}
              title={a.hint}
              onClick={() => setFilter((f) => (f === a.id ? null : a.id))}
            >
              {a.short}
              {counts[a.id] ? <b>{counts[a.id]}</b> : null}
            </button>
          ))}
          {filter && (
            <button className="linkish" onClick={() => setFilter(null)}>
              Show all
            </button>
          )}
        </div>
        <span className="spacer" />
        <div className="bd-week">
          <button className="btn small" aria-label="Previous week" onClick={() => setMonday(addDays(monday, -7))}>‹</button>
          <button className="btn small" onClick={() => setMonday(planningMonday(today))} disabled={monday === planningMonday(today)}>
            {planningMonday(today) === weekStart(today) ? "This week" : "Next week"}
          </button>
          <button className="btn small" aria-label="Next week" onClick={() => setMonday(addDays(monday, 7))}>›</button>
          <span className="bd-week-label">
            {shortDate(monday)} to {shortDate(addDays(monday, 4))}
          </span>
        </div>
      </div>

      {undo && (
        <div className="bd-undo">
          Deleted "{undo.text.length > 40 ? `${undo.text.slice(0, 40)}…` : undo.text}".{" "}
          <button className="linkish" onClick={() => { bd.update(undo.id, { deleted: false }); setUndo(null); }}>Undo</button>
          <button className="linkish" onClick={() => setUndo(null)}>Dismiss</button>
        </div>
      )}
      {bd.error && <div className="banner error">Couldn't save to the shared board: {bd.error}</div>}
      {!bd.loaded ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="bd-board">
          {renderCol("dump", <h3>Braindump</h3>, <span className="muted">{(columns.dump ?? []).filter((x) => !x.note.done).length} to plan</span>)}
          {days.map((d) =>
            renderCol(
              d,
              <h3>{dayName(d)}</h3>,
              <span className="muted">
                {shortDate(d)}
                {d === today && " · today"}
              </span>,
            ),
          )}
        </div>
      )}
      </>
      )}
      {openNote && <NoteDetails key={openNote.id} note={openNote} bd={bd} days={days} onClose={() => setOpenId(null)} onDelete={(n) => { setOpenId(null); remove(n); }} />}
    </div>
  );
}

/** Side panel for one note: rename it and jot down the details, e.g. which products still need photos. */
function NoteDetails({ note, bd, days, onClose, onDelete }: { note: Note; bd: Braindump; days: string[]; onClose: () => void; onDelete: (n: Note) => void }) {
  const [text, setText] = useState(note.text);
  const [details, setDetails] = useState(note.details ?? "");
  const latest = useRef({ text, details });
  latest.current = { text, details };
  const detailsRef = useRef<HTMLTextAreaElement>(null);

  /** What changed since the panel opened. */
  const changes = (): Partial<Note> => {
    const t = latest.current.text.trim();
    const d = latest.current.details.replace(/\s+$/, "");
    const patch: Partial<Note> = {};
    if (t && t !== note.text) {
      patch.text = t;
      // A reworded note gets a fresh guess, unless you'd picked its colour yourself.
      if (note.areaBy !== "me") patch.area = guessArea(t, bd.brain).area;
    }
    if (d !== (note.details ?? "")) patch.details = d || undefined;
    return patch;
  };
  /** Saves whatever changed. Runs on every close, so nothing typed is lost. */
  const commit = () => {
    const patch = changes();
    if (Object.keys(patch).length) bd.update(note.id, patch);
  };
  const close = () => {
    commit();
    onClose();
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    const onKey = (k: KeyboardEvent) => k.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const el = detailsRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  const col = note.day && days.includes(note.day) ? note.day : note.day ? "other" : "dump";

  return (
    <>
      <div className="scrim" onClick={close} />
      <aside className={`drawer bd-details a-${note.area}`} role="dialog" aria-modal="true" aria-label={note.text}>
        <header>
          <span className={`area-chip a-${note.area}`}>{areaLabel(note.area)}</span>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn ghost" onClick={close} aria-label="Close">✕</button>
        </header>
        <div className="field">
          <label htmlFor="bd-title">Note</label>
          <textarea
            id="bd-title"
            className="bd-details-title"
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                detailsRef.current?.focus();
              }
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="bd-details">Details</label>
          <textarea
            id="bd-details"
            ref={detailsRef}
            className="bd-details-body"
            rows={10}
            value={details}
            placeholder={"Anything that helps you get it done, e.g.\n- Navy scrunchie\n- Olive tote bag\n- New colour headbands"}
            onChange={(e) => setDetails(e.target.value)}
          />
          <p className="muted small">Saves when you close this panel.</p>
        </div>
        <div className="field">
          <label htmlFor="bd-day">Planned for</label>
          <select
            id="bd-day"
            value={col}
            onChange={(e) => {
              // Move it, keeping anything typed so far.
              const patch = changes();
              bd.save(placeNote(bd.notes.map((n) => (n.id === note.id ? { ...n, ...patch } : n)), note.id, e.target.value, 999));
            }}
          >
            <option value="dump">Braindump</option>
            {col === "other" && note.day && <option value="other" disabled>{dayName(note.day)} {shortDate(note.day)}</option>}
            {days.map((d) => (
              <option key={d} value={d}>
                {dayName(d)} {shortDate(d)}
              </option>
            ))}
          </select>
        </div>
        <div className="actions bd-details-actions">
          <button className="btn primary" onClick={close}>Done</button>
          <span className="spacer" style={{ flex: 1 }} />
          <button className="btn ghost" onClick={() => onDelete(note)}>Delete note</button>
        </div>
      </aside>
    </>
  );
}

function Sticky({
  note,
  carried,
  days,
  dragging,
  onDragStart,
  onDragEnd,
  bd,
  onDelete,
  onTick,
  onOpen,
}: {
  onOpen: () => void;
  onDelete: (n: Note) => void;
  onTick: (n: Note) => void;
  note: Note;
  carried?: boolean;
  days: string[];
  dragging: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  bd: Braindump;
}) {
  const [picking, setPicking] = useState(false);
  const tilt = (parseInt(note.id.slice(-2), 16) % 5) - 2;
  const col = note.day && days.includes(note.day) ? note.day : "dump";

  return (
    <article
      data-note={note.id}
      className={`sticky a-${note.area}${note.done ? " done" : ""}${dragging ? " dragging" : ""}`}
      style={{ "--tilt": `${tilt * 0.6}deg` } as React.CSSProperties}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <button type="button" className="sticky-open" onClick={onOpen} title="Open to add details">
        <span className="sticky-text">{note.text}</span>
        {note.details && (
          <span className="sticky-details">
            <span aria-hidden="true">≡ </span>
            {note.details}
          </span>
        )}
      </button>
      {note.done && (
        <div className="sticky-next">
          <span>Done! What next?</span>
          <button onClick={() => bd.reuse(note.id)} title="Back to the braindump pile, to plan again for another week">↩ Use again</button>
          <button onClick={() => bd.clear(note.id)} title="Take it off the board. It stays on your done list.">Clear</button>
        </div>
      )}
      {carried && note.day && <div className="sticky-carried">Carried over from {dayName(note.day).slice(0, 3)} {shortDate(note.day)}</div>}
      <footer>
        <button className="sticky-area" onClick={() => setPicking((p) => !p)} title={note.areaBy === "brain" ? "Coloured by the brain. Click to change." : "Click to change"}>
          {AREAS.find((a) => a.id === note.area)?.short}
          {note.areaBy === "brain" && <span aria-hidden="true"> ✦</span>}
        </button>
        <span className="spacer" />
        <select
          className="sticky-move"
          aria-label="Move to"
          value={col}
          onChange={(e) => bd.save(placeNote(bd.notes, note.id, e.target.value, 999))}
        >
          <option value="dump">Braindump</option>
          {days.map((d) => (
            <option key={d} value={d}>
              {dayName(d)}
            </option>
          ))}
        </select>
        <button className="sticky-btn" aria-label={note.done ? "Mark not done" : "Mark done"} title={note.done ? "Not done" : "Done"} onClick={() => onTick(note)}>
          {note.done ? "↺" : "✓"}
        </button>
        <button className="sticky-btn" aria-label="Delete note" title="Delete" onClick={() => onDelete(note)}>
          ×
        </button>
      </footer>
      {picking && (
        <div className="sticky-picker">
          {AREAS.map((a) => (
            <button
              key={a.id}
              className={`area-chip a-${a.id}`}
              aria-pressed={a.id === note.area}
              onClick={() => {
                bd.setArea(note.id, a.id);
                setPicking(false);
              }}
            >
              {a.short}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
