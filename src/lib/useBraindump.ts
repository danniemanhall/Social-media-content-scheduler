import { useCallback, useEffect, useRef, useState } from "react";
import type { Store } from "./store";
import { BRAIN_KEY, cleanNotes, mergeNotes, NOTES_KEY, type Note } from "./braindump";
import { learn, type AreaId, type Brain } from "./areas";

export type Braindump = ReturnType<typeof useBraindump>;

/** Braindump notes, shared through the app's settings store and merged note-by-note so two people can work at once. */
export function useBraindump(store: Store) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [brain, setBrain] = useState<Brain>({});
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const notesRef = useRef(notes);
  notesRef.current = notes;
  const queue = useRef(Promise.resolve());

  const refresh = useCallback(async () => {
    try {
      const remote = cleanNotes(await store.getSetting<Note[]>(NOTES_KEY));
      setNotes((local) => mergeNotes(local, remote));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [store]);

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const [n, b] = await Promise.all([store.getSetting<Note[]>(NOTES_KEY), store.getSetting<Brain>(BRAIN_KEY)]);
        if (!live) return;
        setNotes(cleanNotes(n));
        setBrain(b ?? {});
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (live) setLoaded(true);
      }
    })();
    // Pick up the other person's changes now and then, and whenever the tab comes back into view.
    const id = setInterval(() => void refresh(), 60_000);
    const onVis = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      live = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [store, refresh]);

  /** Applies changed notes locally at once, then saves them merged with whatever is stored now. */
  const save = useCallback(
    (changed: Note[]) => {
      if (!changed.length) return;
      setNotes((local) => mergeNotes(local, changed));
      queue.current = queue.current.then(async () => {
        try {
          const remote = cleanNotes(await store.getSetting<Note[]>(NOTES_KEY));
          const merged = mergeNotes(mergeNotes(remote, notesRef.current), changed);
          await store.setSetting(NOTES_KEY, merged);
          setError(null);
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
        }
      });
    },
    [store],
  );

  const update = useCallback(
    (id: string, patch: Partial<Note>) => {
      const n = notesRef.current.find((x) => x.id === id);
      if (n) save([{ ...n, ...patch, updatedAt: new Date().toISOString() }]);
    },
    [save],
  );

  /** You picked a colour by hand: remember it on the note and teach the brain. */
  const setArea = useCallback(
    (id: string, area: AreaId) => {
      const n = notesRef.current.find((x) => x.id === id);
      if (!n) return;
      update(id, { area, areaBy: "me" });
      setBrain((b) => {
        const next = learn(b, n.text, area);
        void store.setSetting(BRAIN_KEY, next).catch(() => undefined);
        return next;
      });
    },
    [store, update],
  );

  return { notes, brain, loaded, error, save, update, setArea, refresh };
}
