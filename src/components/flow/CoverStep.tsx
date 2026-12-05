import { useMemo, useRef, useState } from "react";
import { lastUsedMap, suggestMedia } from "../../lib/brandFit";
import { addLocalFile } from "../../lib/localMedia";
import { isImage } from "../../lib/reel";
import type { MediaRef } from "../../lib/types";
import { MediaPicker } from "../MediaPicker";
import { Thumb } from "../Thumb";
import { useImageUrl } from "./useMediaUrl";
import type { StepProps } from "./PostFlow";

/** The photos worth offering as a reel cover: the reel's own photos first, then lifestyle and product suggestions. */
export function coverCandidates(own: MediaRef[], suggested: MediaRef[], max = 10): MediaRef[] {
  const seen = new Set<string>();
  return [...own, ...suggested].filter((m) => isImage(m) && !seen.has(m.id) && seen.add(m.id)).slice(0, max);
}

/**
 * Reels only: pick the photo Instagram shows as the reel's cover, on the reel itself and on the profile grid.
 * Skipping it leaves Instagram to use the first frame.
 */
export function CoverStep({ slot, cal, lib, save, next }: StepProps) {
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const own = useMemo(() => (slot.stillMedia ?? slot.media).filter(isImage), [slot.stillMedia, slot.media]);
  const suggested = useMemo(() => {
    if (!lib.index?.items.length) return [];
    return suggestMedia({ ...slot, media: [] }, lib.index.items, lib.looks, lastUsedMap(cal.slots, slot.id), slot.date, 24, lib.tags)
      .map((s) => {
        const { path: _p, ...ref } = s.media;
        return ref as MediaRef;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib.index, lib.tags, slot.ideaId, slot.title]);
  const options = coverCandidates(slot.cover ? [slot.cover, ...own] : own, suggested);
  const pick = (cover: MediaRef) => save({ cover });

  const upload = async (files: FileList) => {
    const f = Array.from(files).find((x) => x.type.startsWith("image/"));
    if (!f) return;
    setBusy(true);
    try {
      pick(await addLocalFile(f));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flow-card">
      <h3>Reel cover</h3>
      <p className="hint">
        The photo people see before the reel plays, and the square on your profile grid. Pick one that sits well next to your other posts.
      </p>
      <div className="cover-layout">
        <div className="cover-options">
          {options.map((m) => (
            <button key={m.id} type="button" className={`suggest-item pick ${slot.cover?.id === m.id ? "on" : ""}`} onClick={() => pick(m)} aria-pressed={slot.cover?.id === m.id}>
              <Thumb media={m} className="img" />
              <span className="name">{m.name.replace(/\.[a-z0-9]+$/i, "")}</span>
              <span className="tick">{slot.cover?.id === m.id ? "✓ Cover" : "Use as cover"}</span>
            </button>
          ))}
          {!options.length && <p className="hint">No photos yet. Choose one from Drive or upload one.</p>}
        </div>
        {slot.cover && <CoverPreview media={slot.cover} />}
      </div>
      <div className="flow-nav">
        <button type="button" className="btn ghost" onClick={() => setPicking(true)}>Choose from Drive</button>
        <button type="button" className="btn ghost" onClick={() => fileInput.current?.click()} disabled={busy}>{busy ? "Adding…" : "Upload"}</button>
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => e.target.files && upload(e.target.files)} />
        <span className="spacer" />
        {slot.cover ? (
          <button type="button" className="btn ghost" onClick={() => save({ cover: undefined })}>No cover</button>
        ) : (
          <span className="hint">No cover: Instagram uses the first frame.</span>
        )}
        <button type="button" className="btn primary" onClick={() => next()}>Next: music</button>
      </div>
      {picking && (
        <MediaPicker
          lib={lib}
          onClose={() => setPicking(false)}
          onPick={(items) => {
            setPicking(false);
            const first = items.find(isImage);
            if (first) pick(first);
          }}
        />
      )}
    </div>
  );
}

/** The cover as the reel (9:16) and as its profile grid square (3:4, centred). */
function CoverPreview({ media }: { media: MediaRef }) {
  const url = useImageUrl(media);
  const bg = url ? { backgroundImage: `url("${url}")` } : undefined;
  return (
    <div className="cover-preview">
      <div>
        <div className="cropped" style={{ aspectRatio: "9 / 16", ...bg }} />
        <div className="hint">On the reel</div>
      </div>
      <div>
        <div className="cropped" style={{ aspectRatio: "3 / 4", ...bg }} />
        <div className="hint">On your grid</div>
      </div>
    </div>
  );
}
