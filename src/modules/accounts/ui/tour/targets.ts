// Where each tour stop's target is on its page (./steps TargetId). Read from the page as it stands, by what the page already has (its
// composer's id, its heading, its links, the bell's name), so no page carries anything for the tour; a page that changes its markup makes
// its stop fall back to the card's own picture rather than break. Browser only.
import type { TargetId } from "./steps";

const shown = (e: Element | null): e is HTMLElement => !!e && (() => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })();
const first = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel)).find(shown) ?? null;
/** the element, or the first parent at least this wide and tall (and no taller than `maxH`): a whole card round a heading or a link */
function upTo(e: HTMLElement | null, w: number, h = 0, maxH = Infinity, depth = 10): HTMLElement | null {
  let x = e;
  for (let i = 0; x && i < depth; i++, x = x.parentElement) { const r = x.getBoundingClientRect(); if (r.height > maxH) break; if (r.width >= w && r.height >= h) return x; }
  return e;
}
const all = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel)).filter(shown);
const area = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return r.width * r.height; };
/** a width a card or column must reach, no wider than the screen allows (a phone is narrower than any desktop card) */
const wide = (n: number) => Math.min(n, window.innerWidth - 48);
const heading = () => first("main h1:not(.sr-only)") ?? first("main h1");

export type Found = { els: HTMLElement[]; /** the page has nothing of its own to show yet: the card draws its picture */ thin?: boolean };

/** The elements a stop lights (their joined box), or null while the page is not ready. */
export function findTarget(id: TargetId): Found | null {
  switch (id) {
    case "composer": { const t = first("#studio-box"); const f = t?.closest("form"); return f && shown(f) ? { els: [f] } : null; }
    case "studio-side": { const t = first("#studio-box"); const s = t?.closest("section"); return s && shown(s) ? { els: [s] } : null; }
    case "project": { const h = heading(); return h ? { els: [upTo(h, wide(600))!] } : null; }
    case "analytics": case "insights": {
      const h = heading();
      if (!h) return null;
      // the projects to read, as cards; none yet and the heading alone is lit, with the card's picture
      const cards = Array.from(document.querySelectorAll<HTMLElement>("main a")).filter((a) => shown(a) && /read it/i.test(a.textContent ?? "")).map((a) => upTo(a, 260, 160)!).slice(0, 4);
      return cards.length ? { els: [upTo(h, 300)!, ...cards] } : { els: [upTo(h, 300)!], thin: true };
    }
    // a job itself: the biggest link to one (a card on the feed, not a code in a banner), as the card round it
    case "market": { const a = all('main a[href^="/jobs/"]').sort((x, y) => area(y) - area(x))[0]; return a ? { els: [upTo(a, wide(400), 160, 900)!] } : null; }
    // the box a post is written in, with its tools and its button, not the feed under it
    case "wire-post": { const t = first('main textarea[placeholder^="Say something"]'); return t ? { els: [upTo(t, 500, 90, 260)!] } : null; }
    // the bell on the rail; on a phone, where there is no rail, the bar's More, which carries the same count
    case "bell": { const b = first('button[aria-label*="otification"], a[aria-label*="otification"]') ?? first('summary[aria-label="More places"]'); return b ? { els: [b] } : null; }
    // the rooms as cards (a door's small chip is a link too, so the first link that opens out into a card)
    case "rooms": {
      const card = all('main a[href^="/societies/"]:not([href="/societies/new"])').map((a) => upTo(a, 260, 200, 700)!).find((c) => { const r = c.getBoundingClientRect(); return r.height >= 200 && r.width <= 620; });
      if (!card) return null;
      const grid = card.parentElement && card.parentElement.getBoundingClientRect().width >= wide(600) && card.parentElement.getBoundingClientRect().height <= 900 ? card.parentElement : card;
      return { els: [grid] };
    }
    // the room's head: its name, its door, what it is for and its buttons
    case "society": { const h = heading(); return h ? { els: [upTo(h, wide(900), 150, 640)!] } : null; }
  }
}

/** On a list page, the first link on to the page itself (a project, a society). */
export const firstLink = (sel: string) => first(sel)?.getAttribute("href") ?? null;

/** The box round several elements, in the window's terms. */
export function boxOf(els: HTMLElement[]) {
  const rs = els.map((e) => e.getBoundingClientRect());
  const left = Math.min(...rs.map((r) => r.left)), top = Math.min(...rs.map((r) => r.top));
  return { left, top, width: Math.max(...rs.map((r) => r.right)) - left, height: Math.max(...rs.map((r) => r.bottom)) - top };
}
