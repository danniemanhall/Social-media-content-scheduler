import { useCallback, useEffect, useRef, useState } from "react";
import { BRAND } from "./brand";
import { analysePixels, lookIsOld } from "./brandFit";
import { downloadFile, driveConnected, freshThumbnail, listFolder } from "./drive";
import { useDriveConnected } from "./useDrive";
import { getFile } from "./localMedia";
import { SHEETS_KEY, TAGS_KEY } from "./tags";
export const DEFAULT_FOLDERS = [
    { id: BRAND.links.driveProductPhotos, name: "Product Photos" },
    { id: BRAND.links.driveBrandAssets, name: "Brand Assets" },
];
const FOLDERS_KEY = "mediaFolders";
const INDEX_KEY = "mediaIndex";
const LOOKS_KEY = "mediaLooks";
const MAX_DEPTH = 4;
/** Files bigger than this aren't downloaded just to read their colours. */
const MAX_ANALYSE_BYTES = 25 * 1024 * 1024;
/** Pulls a Drive folder id out of a pasted link, or returns null. */
export function folderIdFrom(input) {
    const s = input.trim();
    const m = s.match(/\/folders\/([\w-]{10,})/) ?? s.match(/[?&]id=([\w-]{10,})/);
    if (m)
        return m[1];
    if (/^[\w-]{20,}$/.test(s))
        return s;
    return null;
}
export function isGooglePhotosLink(input) {
    return /photos\.google\.com|photos\.app\.goo\.gl/.test(input);
}
async function walk(folder, path, depth, out) {
    const items = await listFolder(folder.id);
    for (const it of items) {
        const { isFolder, ...ref } = it;
        if (isFolder) {
            if (depth < MAX_DEPTH)
                await walk({ id: it.id, name: it.name }, `${path}/${it.name}`, depth + 1, out);
        }
        else
            out.push({ ...ref, path });
    }
}
/** Reads an image blob's colours from a 64x64 copy. */
async function lookOfBlob(blob) {
    const bmp = await createImageBitmap(blob, { resizeWidth: 64, resizeHeight: 64, resizeQuality: "medium" });
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(bmp, 0, 0);
    bmp.close();
    return analysePixels(ctx.getImageData(0, 0, 64, 64).data);
}
/** First frame of a video blob, as a look. */
async function lookOfVideo(blob) {
    const url = URL.createObjectURL(blob);
    try {
        const v = document.createElement("video");
        v.muted = true;
        v.src = url;
        await new Promise((res, rej) => {
            v.onloadeddata = () => res();
            v.onerror = () => rej(new Error("Can't read this video"));
        });
        v.currentTime = Math.min(1, (v.duration || 2) / 2);
        await new Promise((res) => (v.onseeked = () => res()));
        const canvas = document.createElement("canvas");
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(v, 0, 0, 64, 64);
        return analysePixels(ctx.getImageData(0, 0, 64, 64).data);
    }
    finally {
        URL.revokeObjectURL(url);
    }
}
/** Works out one file's look, trying the small Drive thumbnail before the full file. */
export async function readLook(m) {
    if (m.source === "local") {
        const blob = await getFile(m.id);
        if (!blob)
            return null;
        return blob.type.startsWith("video/") ? lookOfVideo(blob) : lookOfBlob(blob);
    }
    // Saved thumbnail links expire after a few hours, so ask Drive for a fresh one.
    const thumb = m.source === "drive" && driveConnected() ? ((await freshThumbnail(m.id).catch(() => null)) ?? m.thumbnail) : m.thumbnail;
    if (thumb) {
        try {
            const res = await fetch(thumb, { mode: "cors", credentials: "omit" });
            if (res.ok)
                return await lookOfBlob(await res.blob());
        }
        catch {
            /* thumbnails don't always allow this; fall back to the file itself */
        }
    }
    if (!driveConnected())
        return null;
    if (m.mimeType.startsWith("video/"))
        return null; // too big to download just for colours
    if (m.size && m.size > MAX_ANALYSE_BYTES)
        return null;
    return lookOfBlob(await downloadFile(m.id));
}
export function useMediaLibrary(store) {
    const [folders, setFoldersState] = useState(DEFAULT_FOLDERS);
    const [index, setIndex] = useState(null);
    const [looks, setLooks] = useState({});
    const [progress, setProgress] = useState(null);
    const [error, setError] = useState(null);
    const [tags, setTags] = useState({});
    const [sheets, setSheets] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const looksRef = useRef(looks);
    looksRef.current = looks;
    const sheetsRef = useRef(sheets);
    sheetsRef.current = sheets;
    const tagsRef = useRef(tags);
    tagsRef.current = tags;
    const running = useRef(false);
    useEffect(() => {
        void (async () => {
            try {
                const [f, i, l, t, sh] = await Promise.all([
                    store.getSetting(FOLDERS_KEY),
                    store.getSetting(INDEX_KEY),
                    store.getSetting(LOOKS_KEY),
                    store.getSetting(TAGS_KEY),
                    store.getSetting(SHEETS_KEY),
                ]);
                if (f?.length)
                    setFoldersState(f);
                if (i)
                    setIndex(i);
                if (l)
                    setLooks(l);
                if (t)
                    setTags(t);
                if (sh?.sheets)
                    setSheets(sh.sheets);
            }
            catch (e) {
                setError(e instanceof Error ? e.message : String(e));
            }
            finally {
                setLoaded(true);
            }
        })();
    }, [store]);
    const saveLooks = useCallback(async (next) => {
        setLooks(next);
        // Merge with what others saved meanwhile, so two people don't undo each other.
        const current = (await store.getSetting(LOOKS_KEY)) ?? {};
        await store.setSetting(LOOKS_KEY, { ...current, ...next });
    }, [store]);
    const setFolders = useCallback(async (f) => {
        setFoldersState(f);
        await store.setSetting(FOLDERS_KEY, f);
        housekept.current = false; // a new folder gets scanned on the next pass
    }, [store]);
    /** Reads the look of every file that has none yet, or one from before the backdrop check. */
    const readLooks = useCallback(async (items) => {
        const todo = items.filter((m) => (!looksRef.current[m.id] || lookIsOld(looksRef.current[m.id])) && (m.mimeType.startsWith("image/") || !!m.thumbnail));
        const found = {};
        let done = 0;
        for (const m of todo) {
            setProgress(`Checking colours ${++done} of ${todo.length}…`);
            try {
                const look = await readLook(m);
                if (look)
                    found[m.id] = look;
            }
            catch {
                /* skip files that can't be read */
            }
            if (done % 20 === 0 && Object.keys(found).length)
                await saveLooks({ ...looksRef.current, ...found });
        }
        if (Object.keys(found).length)
            await saveLooks({ ...looksRef.current, ...found });
    }, [saveLooks]);
    /** Makes contact sheets of anything Claude hasn't looked at yet, so the next Claude run can tag them. */
    const prepareSheets = useCallback(async (items) => {
        const { makeSheets, needsSheet } = await import("./sheets");
        const pending = needsSheet(items, tagsRef.current, sheetsRef.current);
        if (!pending.length)
            return;
        await makeSheets(pending, async (sheet) => {
            // Merge with what's saved, so a Claude run marking sheets done isn't undone.
            const saved = (await store.getSetting(SHEETS_KEY))?.sheets ?? [];
            const next = [...saved.filter((x) => x.fileId !== sheet.fileId), sheet];
            setSheets(next);
            await store.setSetting(SHEETS_KEY, { sheets: next });
        }, setProgress);
    }, [store]);
    const refresh = useCallback(async () => {
        if (running.current)
            return;
        running.current = true;
        setError(null);
        try {
            const items = [];
            for (const f of folders) {
                setProgress(`Listing ${f.name}…`);
                await walk(f, f.name, 1, items);
            }
            const seen = new Set();
            const unique = items.filter((m) => !seen.has(m.id) && seen.add(m.id));
            const next = { at: new Date().toISOString(), items: unique, folderIds: folders.map((f) => f.id) };
            setIndex(next);
            await store.setSetting(INDEX_KEY, next);
            await readLooks(unique);
            await prepareSheets(unique).catch(() => undefined);
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            running.current = false;
            setProgress(null);
        }
    }, [folders, store, readLooks, prepareSheets]);
    // Housekeeping once Drive is connected, so nobody has to remember to click
    // Scan: scan again when a folder was added since the last scan, re-read old
    // colour checks, and prepare contact sheets of new photos for Claude.
    const connected = useDriveConnected();
    const housekept = useRef(false);
    useEffect(() => {
        if (housekept.current || running.current || !loaded || !connected)
            return;
        housekept.current = true;
        const scanned = new Set(index?.folderIds ?? []);
        const missing = !index || folders.some((f) => !scanned.has(f.id) && !index.items.some((m) => m.path === f.name || m.path?.startsWith(`${f.name}/`)));
        if (missing) {
            void refresh();
            return;
        }
        running.current = true;
        void (async () => {
            try {
                if (index.items.some((m) => lookIsOld(looksRef.current[m.id])))
                    await readLooks(index.items);
                await prepareSheets(index.items);
            }
            catch {
                /* try again next visit */
            }
            finally {
                running.current = false;
                setProgress(null);
            }
        })();
    }, [loaded, connected, index, folders, refresh, readLooks, prepareSheets]);
    const lookFor = useCallback(async (m) => {
        const known = looksRef.current[m.id];
        if (known && !lookIsOld(known))
            return known;
        try {
            const look = await readLook(m);
            if (look)
                await saveLooks({ ...looksRef.current, [m.id]: look });
            return look;
        }
        catch {
            return null;
        }
    }, [saveLooks]);
    const untagged = index ? index.items.filter((m) => !tags[m.id]).length : 0;
    return { folders, index, looks, progress, error, setFolders, refresh, lookFor, tags, untagged };
}
