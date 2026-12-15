// Where each tour stop's target is on its page (./steps TargetId), and the page states the tour waits for (./steps CheckId). Read from the
// page as it stands, by what the page already has (its landmarks' names, the composer's id, its buttons' names, the canvas's head), so no
// page carries anything for the tour; a page that changes its markup makes its stop fall back to a card in the middle rather than break.
// Browser only.
import { STUDIO_SAY, type CheckId, type TargetId } from "./steps";

const shown = (e: Element | null): e is HTMLElement => !!e && (() => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })();
const first = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel)).find(shown) ?? null;
const all = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel)).filter(shown);
const one = (el: HTMLElement | null): Found | null => (el ? { els: [el] } : null);
const query = (k: string) => new URLSearchParams(window.location.search).get(k);
const filled = (el: HTMLInputElement | HTMLTextAreaElement | null, n: number) => (el?.value.trim().length ?? 0) >= n;

// the Studio's own landmarks (agent/ui/StudioChat, Sidebar, TurnParts AskChips, board/CanvasHead)
const CONVO = 'section[aria-label="The conversation"]';
const CANVAS = 'aside[aria-label="The canvas"]';
const box = () => document.getElementById("studio-box") as HTMLTextAreaElement | null;
// the other pages' (jobs/ui/market, jobs/ui/work, wire, projects, premium): read off their markup, not given to the tour
const MARKET_SEARCH = "input.mk-doorsearch"; // the Market's own box; its filters draw a hidden second one with the same name
const WIRE_BOX = 'form.wire-compose textarea[name="body"]';
const BANDS = ["overdue", "week", "later", "frozen", "owed", "rest"].map((b) => `main section#${b}`).join(", ");
const MORE = 'section[aria-label="More about this project"]';

export type Found = { els: HTMLElement[] };

/** The newest card was done in the last few seconds (first seen done then, by its id). */
let doneAt: { id: string; t: number } | null = null;
function justDone() {
  const c = all(`${CONVO} section[data-card]`).at(-1);
  if (!c || c.dataset.card !== "done") return false;
  if (doneAt?.id !== c.id) doneAt = { id: c.id, t: Date.now() };
  return Date.now() - doneAt.t < 4000;
}

/** The elements a stop lights (their joined box), or null while the page is not ready. */
export function findTarget(id: TargetId): Found | null {
  switch (id) {
    case "studio-side": return one(first('aside[aria-label="Conversations"]'));
    case "house": return one(first('nav[aria-label="House"]'));
    case "templates": return one(first(`${CONVO} section[aria-label="Templates"]`));
    case "goal": return one(first(`${CONVO} fieldset`));
    // the box with its tools; the typeahead over it while it is open, so a suggestion can be picked through the window
    case "composer": {
      const f = box()?.closest("form");
      if (!f || !shown(f)) return null;
      const pop = f.querySelector<HTMLElement>(".suggest-pop");
      return { els: shown(pop) ? [f, pop] : [f] };
    }
    case "send": return one(first(`${CONVO} form button[type="submit"][aria-label="Send"]`));
    // the newest exchange, the member's words and the reply being written, not the whole conversation (a long one lit whole moved the
    // card to its top and back as it scrolled)
    case "thread": {
      const items = all(`${CONVO} ol[aria-live] > li`);
      const last = items.at(-1), mine = items.findLast((li) => li !== last && li.classList.contains("justify-self-end"));
      return last ? { els: mine ? [mine, last] : [last] } : null;
    }
    case "asks": return one(first(`${CONVO} section.ask-panel`));
    // a card the Studio drew for the member to say yes to (agent/ui/ProposalCard), the newest one
    case "proposal": return one(all(`${CONVO} section[data-card="pending"]`).at(-1) ?? null);
    case "canvas-head": return one(first(`${CANVAS} .canvas-head`));
    // the first few jobs, not the whole list down past the fold
    case "bricks": {
      const items = all(`${CANVAS} li.brick`).slice(0, 3);
      return items.length ? { els: items } : null;
    }
    case "open-project": {
      const b = all(`${CANVAS} .canvas-head a, ${CANVAS} .canvas-head button`).find((e) => /open project/i.test(e.textContent ?? ""));
      return one(b ?? null);
    }
    case "plan-button": return one(first(`${CONVO} button.plan-nudge`));

    // the first job of the feed (a card is most of a screen tall), else the feed's own empty state
    case "market-wall": return one(first("[data-market-wall] article") ?? first('section[aria-label="Every job"]'));
    case "market-search": return one(first(MARKET_SEARCH)?.closest<HTMLElement>("form") ?? null);
    case "market-inside": return one(first('nav[aria-label="Inside the Market"]'));
    case "market-view": return one(first('nav[aria-label="How the jobs are laid out"]'));
    case "market-job": return one(first("[data-market-wall] article"));
    case "job-price": return one(first('aside[aria-label="The price and the next move"]'));

    case "work-side": return one(first('nav[aria-label="Which side"]'));
    case "work-map": return one(first(".wm-map"));
    case "work-bands": return one(first(BANDS) ?? first('main [data-empty="true"]'));

    case "wire-post": return one(first('section[aria-label="Posts"] article.wire-row'));
    case "wire-compose": return one(first("form.wire-compose"));
    case "wire-lens": return one(first('nav[aria-label="Lens"]'));

    // the first few projects, not the whole list
    case "projects-list": {
      const cards = all('main a.prj-card[href^="/projects/"]').slice(0, 3);
      return cards.length ? { els: cards } : null;
    }
    case "project-head": return one(first("main#main header"));
    case "project-bricks": return one(first('section[aria-labelledby="map-h"]'));
    case "project-more": return one(first(MORE));

    case "plans-cards": return one(first("#plans"));
    case "plans-pay": return one(first('[role="radiogroup"][aria-label="How you pay"]'));
    case "plans-for": return one(first('[role="radiogroup"][aria-label="Plans for"]'));
    case "plans-credits": return one(first("section#credits"));
  }
}

/** Whether the page is in a state the tour waits for. */
export function holds(c: CheckId): boolean {
  switch (c) {
    // a new conversation: the four choices drawn and nothing said yet
    case "fresh": return window.location.pathname === "/studio" && !!document.querySelector(`${CONVO} fieldset`) && !document.querySelector(`${CONVO} ol[aria-live]`);
    case "goal-picked": return !!document.querySelector(`${CONVO} fieldset button[aria-pressed="true"]`);
    case "typed": return filled(box(), 3);
    case "sent": return !!document.querySelector(`${CONVO} ol[aria-live] > li`) || holds("busy");
    // a turn being written, a card being done, or a card just done whose result the page is still fetching (the plan after "Break it
    // down": without it the card read "Keep it going" for the moment between)
    case "busy": return !!first(`${CONVO} button[aria-label="Stop"], ${CONVO} section[data-card][aria-busy="true"]`) || justDone();
    case "asking": return !!first(`${CONVO} section.ask-panel`);
    case "proposed": return !!first(`${CONVO} section[data-card="pending"]`);
    // the newest card the Studio drew could not be done (a sentence it cannot plan)
    case "refused": return ["refused", "failed"].includes(all(`${CONVO} section[data-card]`).at(-1)?.dataset.card ?? "");
    case "planned": return !!document.querySelector(`${CANVAS} .canvas-head`);
    case "brick-open": return !!document.querySelector(`${CANVAS} li.brick details[open]`);
    case "project-open": return /^\/projects\/(?!new)[^/]+/.test(window.location.pathname);

    case "market-typed": return filled(first(MARKET_SEARCH) as HTMLInputElement | null, 2) || !!query("q");
    case "market-grid": return query("view") === "grid";
    case "job-open": return /^\/jobs\/(?!new)[^/]+$/.test(window.location.pathname);
    case "work-switched": return !!query("side");
    case "work-mapped": return !!first(".wm-map");
    case "wire-posts": return !!first('section[aria-label="Posts"] article.wire-row');
    case "wire-composer": return !!first("form.wire-compose");
    case "wire-typed": return filled(first(WIRE_BOX) as HTMLTextAreaElement | null, 3);
    case "wire-following": return query("lens") === "following";
    case "has-projects": return !!first('main a.prj-card[href^="/projects/"]');
    case "project-list-view": return document.getElementById("pm-tab-list")?.getAttribute("aria-selected") === "true";
    case "project-folded-open": return !!document.querySelector(`${MORE} button[aria-controls$="-p"][aria-expanded="true"]`);
    case "plans-six": return document.querySelectorAll('[role="radiogroup"][aria-label="How you pay"] [role="radio"]')[1]?.getAttribute("aria-checked") === "true";
    case "plans-investors": return document.querySelectorAll('[role="radiogroup"][aria-label="Plans for"] [role="radio"]')[1]?.getAttribute("aria-checked") === "true";
    case "plans-both": return !!first('[role="radiogroup"][aria-label="Plans for"]');
  }
}

/** An idea from the card put in the box the stop lights: the Studio's by its own event; a plain box (the Market's search, the Wire's
 *  post) by setting its value the way typing does, so the page's own state follows. */
export function fillIdea(id: TargetId, text: string) {
  if (id === "composer") { window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: text })); return; }
  const el = id === "market-search" ? first(MARKET_SEARCH) as HTMLInputElement | null : id === "wire-compose" ? first(WIRE_BOX) as HTMLTextAreaElement | null : null;
  if (!el) return;
  const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set;
  set?.call(el, text);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.focus();
}

/** On a list page, the first link on to the page itself (a project). */
export const firstLink = (sel: string) => first(sel)?.getAttribute("href") ?? null;

/** The box round several elements, in the window's terms. */
export function boxOf(els: HTMLElement[]) {
  const rs = els.map((e) => e.getBoundingClientRect());
  const left = Math.min(...rs.map((r) => r.left)), top = Math.min(...rs.map((r) => r.top));
  return { left, top, width: Math.max(...rs.map((r) => r.right)) - left, height: Math.max(...rs.map((r) => r.bottom)) - top };
}
