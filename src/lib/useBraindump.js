import { useCallback, useEffect, useRef, useState } from "react";
import { BRAIN_KEY, cleanNotes, doneEntry, doneKey, mergeDone, mergeNotes, NOTES_KEY, recycle } from "./braindump";
import { todayISO } from "./dates";
import { learn } from "./areas";
/** Braindump notes, shared through the app's settings store and merged note-by-note so two people can work at once. */
export function useBraindump(store, email = null) {
    const [notes, setNotes] = useState([]);
    const [brain, setBrain] = useState({});
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(null);
    const notesRef = useRef(notes);
    notesRef.current = notes;
    const queue = useRef(Promise.resolve());
    const refresh = useCallback(async () => {
        try {
            const remote = cleanNotes(await store.getSetting(NOTES_KEY));
            setNotes((local) => mergeNotes(local, remote));
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
    }, [store]);
    useEffect(() => {
        let live = true;
        void (async () => {
            try {
                const [n, b] = await Promise.all([store.getSetting(NOTES_KEY), store.getSetting(BRAIN_KEY)]);
                if (!live)
                    return;
                setNotes(cleanNotes(n));
                setBrain(b ?? {});
            }
            catch (e) {
                if (live)
                    setError(e instanceof Error ? e.message : String(e));
            }
            finally {
                if (live)
                    setLoaded(true);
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
    const save = useCallback((changed) => {
        if (!changed.length)
            return;
        setNotes((local) => mergeNotes(local, changed));
        queue.current = queue.current.then(async () => {
            try {
                const remote = cleanNotes(await store.getSetting(NOTES_KEY));
                const merged = mergeNotes(mergeNotes(remote, notesRef.current), changed);
                await store.setSetting(NOTES_KEY, merged);
                setError(null);
            }
            catch (e) {
                setError(e instanceof Error ? e.message : String(e));
            }
        });
    }, [store]);
    const update = useCallback((id, patch) => {
        const n = notesRef.current.find((x) => x.id === id);
        if (n)
            save([{ ...n, ...patch, updatedAt: new Date().toISOString() }]);
    }, [save]);
    /** You picked a colour by hand: remember it on the note and teach the brain. */
    const setArea = useCallback((id, area) => {
        const n = notesRef.current.find((x) => x.id === id);
        if (!n)
            return;
        update(id, { area, areaBy: "me" });
        setBrain((b) => {
            const next = learn(b, n.text, area);
            void store.setSetting(BRAIN_KEY, next).catch(() => undefined);
            return next;
        });
    }, [store, update]);
    /** The done list, per year, loaded when first needed. */
    const [done, setDone] = useState({});
    const doneRef = useRef(done);
    doneRef.current = done;
    const loadYear = useCallback(async (year) => {
        try {
            const list = (await store.getSetting(doneKey(year))) ?? [];
            setDone((d) => ({ ...d, [year]: mergeDone(d[year] ?? [], list) }));
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
    }, [store]);
    useEffect(() => {
        void loadYear(todayISO().slice(0, 4));
    }, [loadYear]);
    const saveDone = useCallback((changed) => {
        const years = [...new Set(changed.map((e) => e.day.slice(0, 4)))];
        setDone((d) => {
            const next = { ...d };
            for (const y of years)
                next[y] = mergeDone(d[y] ?? [], changed.filter((e) => e.day.startsWith(y)));
            return next;
        });
        queue.current = queue.current.then(async () => {
            try {
                for (const y of years) {
                    const remote = (await store.getSetting(doneKey(y))) ?? [];
                    await store.setSetting(doneKey(y), mergeDone(remote, changed.filter((e) => e.day.startsWith(y))));
                }
            }
            catch (e) {
                setError(e instanceof Error ? e.message : String(e));
            }
        });
    }, [store]);
    /** Tick or untick a note. Every tick goes on the done list; the note then waits for "use again" or "clear". */
    const toggleDone = useCallback((id) => {
        const n = notesRef.current.find((x) => x.id === id);
        if (!n)
            return;
        const today = todayISO();
        if (n.done) {
            const last = Object.values(doneRef.current)
                .flat()
                .filter((e) => e.noteId === id && !e.undone)
                .sort((a, b) => b.doneAt.localeCompare(a.doneAt))[0];
            if (last)
                saveDone([{ ...last, undone: true }]);
            update(id, { done: false });
            return;
        }
        saveDone([doneEntry(n, today, email)]);
        update(id, { done: true });
    }, [email, saveDone, update]);
    /** Ticked by mistake: take it off the done list, and untick the note if it's still waiting on the board. */
    const removeDone = useCallback((e) => {
        saveDone([{ ...e, undone: true }]);
        const n = notesRef.current.find((x) => x.id === e.noteId);
        if (n?.done && !n.deleted)
            update(n.id, { done: false });
    }, [saveDone, update]);
    /** After ticking: put the note back in the braindump for another week. It stays on the done list. */
    const reuse = useCallback((id) => {
        const n = notesRef.current.find((x) => x.id === id);
        if (n)
            save([recycle(n)]);
    }, [save]);
    /** After ticking: take the note off the board. It stays on the done list. */
    const clear = useCallback((id) => update(id, { deleted: true }), [update]);
    return { notes, brain, loaded, error, save, update, setArea, refresh, done, loadYear, toggleDone, reuse, clear, removeDone };
}
