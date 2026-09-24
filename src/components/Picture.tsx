"use client";
import * as React from "react";
import { IdentitySquare } from "./IdentitySquare";
import { Framed, readFrame, type FrameId } from "./Frame";
import { MEMBER_BY_HANDLE } from "@/lib/seed";

/* D2 · PICTURES.
   Two things were missing and both are ordinary: a person can set a profile
   picture from any image, and a post can carry one.

   A picture somebody sets is theirs and nobody else's business, so it is read
   from the file, held in the browser, and never sent anywhere. A picture a post
   carries where no file was attached is DRAWN — a deterministic field derived
   from the post's own code, in its field's colour, so a wall of posts has
   something to look at and nothing is invented about what it shows. */

const PIC_KEY = "pantara.picture.v1";

export function readPicture(handle: string): string | null {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(window.localStorage.getItem(PIC_KEY) || "{}")[handle] ?? null; } catch { return null; }
}
export function writePicture(handle: string, data: string | null) {
  try {
    const all = JSON.parse(window.localStorage.getItem(PIC_KEY) || "{}");
    if (data) all[handle] = data; else delete all[handle];
    window.localStorage.setItem(PIC_KEY, JSON.stringify(all));
  } catch { /* private window */ }
  window.dispatchEvent(new CustomEvent("pantara:picture", { detail: handle }));
}

/** The identity square, replaced by a picture once somebody sets one, inside the
    frame they have equipped. Every avatar in the product comes through here. */
export function Avatar({ handle, size = 28, title, stack }: {
  handle: string; size?: number; title?: boolean;
  /** ⛔ ROUND 29 · N4 · THIS FACE IS ONE OF A GROUP, AND THE GROUP'S DOOR IS THE
   *  ROW'S. *A constellation of ten members on a society card is not ten
   *  portraits — it is one object meaning "these people", and what it owes a
   *  reader is the LIST of them, which the card already opens onto.*
   *  ⚑ **IT IS A DECLARATION, NOT AN EXCUSE:** `npm run reachable` counts these
   *  separately and prints them, so a stack can never quietly become the way to
   *  hide a face that should have been a door. */
  stack?: boolean;
}) {
  const [pic, setPic] = React.useState<string | null>(null);
  const [frame, setFrame] = React.useState<FrameId>("none");

  React.useEffect(() => {
    const read = () => { setPic(readPicture(handle)); setFrame(readFrame(handle)); };
    read();
    window.addEventListener("pantara:picture", read);
    window.addEventListener("pantara:frame", read);
    return () => {
      window.removeEventListener("pantara:picture", read);
      window.removeEventListener("pantara:frame", read);
    };
  }, [handle]);

  const inner = pic ? (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img src={pic} alt="" width={size} height={size}
      style={{ width: size, height: size, borderRadius: size >= 24 ? 10 : Math.round(size * 0.3), objectFit: "cover", display: "block", flex: "0 0 auto" }} />
  ) : <IdentitySquare handle={handle} size={size} title={title} />;

  /* A frame on a 16px mark in a table row is noise; frames appear at the sizes
     where somebody is actually being looked at. */
  const face = frame === "none" || size < 26 ? inner : <Framed frame={frame} size={size}>{inner}</Framed>;

  /* ─── ⛔ ROUND 29 · N4 · THE FACE SAYS WHOSE IT IS ─────────────────────────
     > # ⛔ **THIS PRODUCT DRAWS A PERSON'S FACE AT 53 SITES AND NOTHING IN THE DOM SAID WHO IT WAS.**
     > *Which is the root of the row AND the reason it could not be measured: a
     > first attempt to count unpressable faces in the browser matched **zero
     > elements on ten routes** and would have reported that as a pass —
     > `ROUND-19` §③, the instrument describing itself.*
     ⚑ **ONE ATTRIBUTE, AND IT IS NOT DECORATION.** *`npm run reachable` reads
     it to ask, of every face on every route, whether a member can get from it to
     the person — and `data-` is the only channel that survives the `<img>` and
     the `<svg>` branches alike.*
     ⛔ *It is not `aria-label`: the face is decorative BESIDE a name that already
     says it, and announcing the handle twice to a screen reader is worse than
     silence. This is for the instrument and for CSS, not for the reader.* */
  return <span data-who={handle} data-stack={stack ? "" : undefined} style={{ display: "contents" }}>{face}</span>;
}

/* M2 · THE PREMIUM MARK. A small badge beside the name saying the person pays.
   It is deliberately NOT near the standing figure and deliberately not the
   confirm colour: nothing bought may be mistaken for something earned. */
/* ⛔ ROUND 29 · N2/N4 · 14 → 13, AND THE REASON IS WHY NOBODY HAD SEEN IT.
   *`npm run type` went red on this default the moment `0025_tier.sql` made
   `tier` real: `lib/db/members.ts` had hardcoded `tier: "standard"` for every
   member built from a row, so this component returned `null` for everybody and
   its size was never drawn.* **A dead component keeps its faults perfectly.** */
export function PremiumMark({ handle, size = 13 }: { handle: string; size?: number }) {
  const tier = MEMBER_BY_HANDLE[handle]?.tier;
  if (tier !== "operator" && tier !== "house") return null;
  const house = tier === "house";
  return (
    <span title={house ? "House" : "Operator"} aria-label={house ? "House member" : "Operator member"}
      style={{
        display: "inline-grid", placeItems: "center", flex: "0 0 auto",
        width: size, height: size, borderRadius: size >= 24 ? 10 : Math.round(size * 0.29),
        background: house
          ? "linear-gradient(135deg, var(--color-d-fe), var(--color-brand))"
          : "color-mix(in srgb, var(--color-premium, #c79a18) 82%, #fff)",
        color: "#fff",
      }}>
      <svg width={Math.round(size * 0.66)} height={Math.round(size * 0.66)} viewBox="0 0 20 20" aria-hidden>
        <path d="M3 7l3.4 2.4L10 4l3.6 5.4L17 7l-1.4 8.2H4.4z" fill="currentColor" />
      </svg>
    </span>
  );
}

/** Set, replace or clear your own picture. The file never leaves the browser. */
export function SetPicture({ handle }: { handle: string }) {
  const [pic, setPic] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => { setPic(readPicture(handle)); }, [handle]);

  const take = (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    const r = new FileReader();
    r.onload = () => {
      /* Downscale to 256px so a 4MB photograph is not carried around in storage. */
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        const s = 256;
        c.width = s; c.height = s;
        const ctx = c.getContext("2d")!;
        const k = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, s, s);
        const out = c.toDataURL("image/jpeg", 0.82);
        writePicture(handle, out); setPic(out); setBusy(false);
      };
      img.onerror = () => setBusy(false);
      img.src = String(r.result);
    };
    r.onerror = () => setBusy(false);
    r.readAsDataURL(f);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <Avatar handle={handle} size={56} />
      <input ref={input} type="file" accept="image/*" hidden
        onChange={(e) => take(e.target.files?.[0])} />
      <button type="button" onClick={() => input.current?.click()} disabled={busy}
        style={{ height: 34, padding: "0 15px", borderRadius: 10, fontSize: 13, fontWeight: 650, background: "var(--color-ink)", color: "var(--color-paper)" }}>
        {busy ? "Reading…" : pic ? "Change the picture" : "Set a picture"}
      </button>
      {pic && (
        <button type="button" onClick={() => { writePicture(handle, null); setPic(null); }}
          style={{ height: 34, padding: "0 15px", borderRadius: 10, fontSize: 13, fontWeight: 650, background: "var(--color-sunk)", color: "var(--color-ink-2)" }}>
          Back to the mark
        </button>
      )}
      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", flexBasis: "100%" }}>
        Held in this browser. It is not sent anywhere.
      </span>
    </div>
  );
}
