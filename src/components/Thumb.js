import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { driveConnected, freshThumbnail, restoreDrive } from "../lib/drive";
import { useDriveConnected } from "../lib/useDrive";
import { getFile } from "../lib/localMedia";
/**
 * A media preview that keeps working after Drive's short-lived thumbnail
 * links expire: it asks Drive for a fresh link, and falls back to the file
 * name when there's nothing to show.
 */
export function Thumb({ media, className = "mthumb" }) {
    const [src, setSrc] = useState(null);
    const [failed, setFailed] = useState(false);
    const connected = useDriveConnected();
    useEffect(() => {
        let live = true;
        let objectUrl = null;
        setFailed(false);
        setSrc(null);
        void (async () => {
            if (media.source === "local") {
                const blob = await getFile(media.id);
                if (blob && blob.type.startsWith("image/") && live)
                    setSrc((objectUrl = URL.createObjectURL(blob)));
                return;
            }
            const fresh = (await restoreDrive()) || driveConnected() ? await freshThumbnail(media.id).catch(() => null) : null;
            if (live)
                setSrc(fresh ?? media.thumbnail ?? null);
        })();
        return () => {
            live = false;
            if (objectUrl)
                URL.revokeObjectURL(objectUrl);
        };
    }, [media.id, media.source, media.thumbnail, connected]);
    const video = media.mimeType.startsWith("video/");
    return (_jsxs("div", { className: className, children: [src && !failed ? (_jsx("img", { src: src, alt: media.name, loading: "lazy", onError: () => setFailed(true) })) : (_jsxs("span", { className: "thumb-fallback", children: [_jsx("span", { "aria-hidden": "true", children: video ? "▶" : "◻" }), _jsx("span", { children: connected || media.source === "local" ? media.name : "Connect Drive on the Media tab to see this photo" })] })), video && src && !failed && _jsx("span", { className: "thumb-play", "aria-hidden": "true", children: "\u25B6" })] }));
}
/** A current thumbnail URL for a Drive file (the saved one may have expired). */
export function useThumbUrl(media) {
    const connected = useDriveConnected();
    const [url, setUrl] = useState(media?.source === "drive" ? undefined : media?.thumbnail);
    useEffect(() => {
        let live = true;
        if (!media || media.source !== "drive") {
            setUrl(media?.thumbnail);
            return;
        }
        setUrl(media.thumbnail);
        if (connected)
            void freshThumbnail(media.id).then((u) => live && u && setUrl(u)).catch(() => { });
        return () => {
            live = false;
        };
    }, [media?.id, media?.source, media?.thumbnail, connected]);
    return url;
}
