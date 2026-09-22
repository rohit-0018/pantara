/* ─── ROUND 19 · S2 · THE RETURN ────────────────────────────────────────────

   ⛔ **`ROUND-18.md` §⑪.4 WROTE THIS AS A PRINCIPLE AND NEVER MEASURED IT:**
   *"the Studio is a LOOP and not a destination… every door out leads back to a
   brick with something different true about it. A workspace whose exits all
   lead away from the work is a report."*

   ⚑ **MEASURED TODAY, BY WALKING IT: 18 content doors out of `/block/BL-0104`.
   13 land somewhere that names the work. 10 can get back in one press. EIGHT
   CANNOT.** *`scripts/loop.mjs` is the gate and it is red before this file.*

   ⛔ **AND THE THREE KINDS OF FAILURE ARE NOT ONE PROBLEM:**

     ① **the room the work made** — `/inbox?open=th-blk-BL-0104` exists BECAUSE
        the block exists and its members are computed from who holds the bricks,
        and it named neither. *The relationship is real and was not rendered.*
     ② **the money** — `/money/held` and `/money/owed` hold this block's
        settlements among everybody's, and there is no per-block money view.
     ③ **the market by field** — `/market?d=IT` is a door AWAY by design, and
        `BRIEF-19` S2 is explicit that the exits stay. **The row is about the
        RETURN, not about the exits.**

   ⛔ **SO THE RETURN IS ONE MECHANISM AND NOT EIGHT PATCHES: a door the
   workspace opens carries where it came from, and the topbar renders it.**

   ⚑ **WHY A PATH AND NOT A NAME.** *The obvious version passes a label too, so
   the return can read "← Delivery layer to mainnet".* **It would mean either
   putting a title in a URL — where anybody can edit it and the page would
   print what they typed — or importing `BLOCKS` into a client component, which
   ships the seeded record to the browser.** *The code is the product's own
   idiom, it is already mono everywhere, and it cannot be forged into a
   sentence.*                                                                */

/** the one query key. Typed once, never spelled again. */
export const FROM = "from";

/** ⛔ ONLY A LOCAL PATH. `//evil.com` is a protocol-relative URL and a browser
 *  treats it as another host, so a single leading slash is not enough of a
 *  check — this is the whole reason the validation lives in one function that
 *  both the writer and the reader call. */
export function safeFrom(v: string | null | undefined): string | null {
  if (!v) return null;
  if (!v.startsWith("/") || v.startsWith("//")) return null;
  if (!/^\/[A-Za-z0-9/_-]*$/.test(v)) return null;
  return v;
}

/** append the return to a door. A door already carrying one keeps it — the
 *  first workspace you left is the one you want to get back to. */
export function withFrom(href: string, from: string): string {
  const safe = safeFrom(from);
  if (!safe || href.includes(`${FROM}=`)) return href;
  const [path, q] = href.split("#")[0].split("?");
  const hash = href.includes("#") ? "#" + href.split("#")[1] : "";
  /* a door back to where you already are is not a door out */
  if (path === safe) return href;
  return `${path}?${q ? q + "&" : ""}${FROM}=${encodeURIComponent(safe)}${hash}`;
}

/** what to call the place you came from, from its path alone. */
export function fromLabel(path: string): string {
  const seg = path.split("/").filter(Boolean);
  return seg.length >= 2 ? seg[1] : path;
}
