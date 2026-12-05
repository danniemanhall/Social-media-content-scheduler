import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { clearOutbox, filesFor, outboxReady, sendToOutbox } from "../lib/outbox";
const when = (s) => new Date(`${s.date}T${s.time}:00+02:00`).toLocaleString("en-ZA", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Johannesburg" });
/** Approved posts: hand them to the publisher, or see how posting went. */
export function PostingPanel({ slot, save }) {
    const [ready, setReady] = useState(null);
    const [step, setStep] = useState(null);
    const [error, setError] = useState(null);
    useEffect(() => void outboxReady().then(setReady), []);
    const pub = slot.publish;
    if (!["approved", "scheduled", "posted"].includes(slot.status) && !pub?.error)
        return null;
    if (slot.music === "instagram") {
        if (slot.status === "posted")
            return _jsx("div", { className: "hint-text", children: "Posted by hand." });
        return (_jsxs("div", { children: [_jsxs("div", { className: "hint-text", children: ["This ", slot.format === "story" ? "story" : "post", " uses ", slot.song ? _jsx("b", { children: slot.song.title }) : "a song", " from Instagram, so it's posted by hand: at ", _jsx("b", { children: when(slot) }), " the app shows a reminder. Save the ", slot.format === "reel" ? "reel" : "photos", " to your phone, post it in Instagram and add the song."] }), _jsx("button", { className: "btn small", type: "button", onClick: () => save({ status: "posted" }), children: "I've posted it" })] }));
    }
    if (slot.status === "posted" && pub?.postedAt) {
        return (_jsxs("div", { className: "hint-text", children: ["Posted ", new Date(pub.postedAt).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), pub.ig?.permalink && _jsxs(_Fragment, { children: [" \u00B7 ", _jsx("a", { href: pub.ig.permalink, target: "_blank", rel: "noopener", children: "View on Instagram" })] }), pub.fb?.postId && _jsx(_Fragment, { children: " \u00B7 on Facebook" }), pub.fb?.skipped && _jsxs(_Fragment, { children: [" \u00B7 Facebook: ", pub.fb.skipped] })] }));
    }
    const schedule = async () => {
        setError(null);
        try {
            const files = await sendToOutbox(slot, setStep);
            save({ status: "scheduled", publish: { files, queuedAt: new Date().toISOString() } });
        }
        catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
        finally {
            setStep(null);
        }
    };
    const unschedule = async () => {
        if (pub)
            await clearOutbox(pub.files);
        save({ status: "approved", publish: undefined });
    };
    if (slot.status === "scheduled" && pub) {
        return (_jsxs("div", { children: [_jsxs("div", { className: "hint-text", children: ["Scheduled for ", _jsx("b", { children: when(slot) }), ". It goes out within 15 minutes of that time, to Instagram", slot.format === "story" ? "" : " and Facebook", ".", pub.ig?.containerId && !pub.ig.mediaId && " Instagram is processing the video."] }), pub.error && _jsxs("div", { className: "error-text", children: ["Last try failed: ", pub.error, " It will try again."] }), _jsx("button", { className: "btn small", type: "button", onClick: unschedule, children: "Unschedule" })] }));
    }
    const nothing = filesFor(slot).length === 0;
    return (_jsxs("div", { children: [pub?.error && _jsxs("div", { className: "error-text", children: ["Posting failed: ", pub.error] }), _jsx("div", { className: "row", style: { alignItems: "center", gap: 12 }, children: _jsx("button", { className: "btn primary", type: "button", onClick: schedule, disabled: !ready || !!step || nothing, children: step ?? `Schedule for ${when(slot)}` }) }), _jsx("div", { className: "hint-text", children: ready === false
                    ? "Auto-posting isn't connected yet."
                    : nothing
                        ? slot.format === "reel" ? "Render the reel and save it to Drive first." : "Add a photo or video first."
                        : "Posts to Instagram and the Facebook Page at the date and time above." }), error && _jsx("div", { className: "error-text", children: error })] }));
}
