class ApiStore {
    mode = "shared";
    async req(path, init) {
        const res = await fetch(`/api/${path}`, {
            ...init,
            headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
        });
        if (!res.ok)
            throw new Error(`${res.status} ${await res.text()}`);
        return res.json();
    }
    load(from, to) {
        return this.req(`slots?from=${from}&to=${to}`);
    }
    async save(slots) {
        if (slots.length)
            await this.req("slots", { method: "PUT", body: JSON.stringify(slots) });
    }
    async remove(id) {
        await this.req(`slots/${encodeURIComponent(id)}`, { method: "DELETE" });
    }
    async getSetting(key) {
        return (await this.req(`settings/${key}`)).value;
    }
    async setSetting(key, value) {
        await this.req(`settings/${key}`, { method: "PUT", body: JSON.stringify({ value }) });
    }
}
const LS_SLOTS = "roopip.slots";
const LS_SETTINGS = "roopip.settings";
function readLS(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    }
    catch {
        return fallback;
    }
}
function writeLS(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    }
    catch {
        /* storage full or blocked: keep working in memory */
    }
}
export class LocalStore {
    mode = "device";
    slots = readLS(LS_SLOTS, {});
    settings = readLS(LS_SETTINGS, {});
    async load(from, to) {
        return Object.values(this.slots).filter((s) => s.date >= from && s.date <= to);
    }
    async save(slots) {
        for (const s of slots)
            this.slots[s.id] = s;
        writeLS(LS_SLOTS, this.slots);
    }
    async remove(id) {
        delete this.slots[id];
        writeLS(LS_SLOTS, this.slots);
    }
    async getSetting(key) {
        return this.settings[key] ?? null;
    }
    async setSetting(key, value) {
        this.settings[key] = value;
        writeLS(LS_SETTINGS, this.settings);
    }
}
/** Use the shared database when the API answers, otherwise fall back to this browser. */
export async function openStore() {
    try {
        const res = await fetch("/api/health");
        if (res.ok && (await res.json()).db)
            return new ApiStore();
    }
    catch {
        /* no API (local dev with plain vite) */
    }
    return new LocalStore();
}
export async function whoAmI() {
    try {
        const res = await fetch("/api/me");
        if (!res.ok)
            return null;
        return (await res.json()).email;
    }
    catch {
        return null;
    }
}
