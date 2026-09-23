"use client";
import * as React from "react";
import Link from "next/link";
import { Avatar } from "./Picture";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Micro, Fig, Money, Panel, Btn, Chip, MemberName, Seal } from "./prim";
import { FOLD_WORDS } from "@/lib/wire";
import { plan, refRow, type Known, type Ref, type Words } from "@/lib/mentions";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

/* Wire objective 2: the composer is an act picker. Six acts are declared, and
   four of them are bound to an object — they are unreachable until you name the
   object they act on, and they are reachable wherever that object appears. */

const ACTS = [
  { id: "say", label: "Say", bound: null, hint: "A statement. Nothing is attached.",
    lands: "On the wire, to everybody who reads this lens. One row, and nothing downstream of it — this is the only one of the six acts that does not move a figure somewhere else." },
  { id: "ask", label: "Ask", bound: null, hint: "Demand, stated before a brick exists. The Market reads this.",
    lands: "On the wire, and counted as demand in the Consensus — it moves the open-per-filled figure on the field you named before any brick exists." },
  { id: "cut", label: "Cut a brick", bound: "thread", hint: "Terminates a conversation in a piece of work, written in one transaction with the message that produced it.",
    lands: "The brick is minted and the message that produced it is written in the same transaction. Neither exists without the other." },
  { id: "quote", label: "Quote a brick", bound: "brick", hint: "A priced statement about work the reader can see. Stores the code, never a copy.",
    lands: "On the wire, holding the code and not a copy — when the brick moves, every quote of it moves with it." },
  { id: "offer", label: "Offer to fill", bound: "brick", hint: "Against an open brick. The issuer gets one terminal decision.",
    lands: "In the issuer's inbox with one decision on it. They take it or they do not; there is no third state and no negotiation loop." },
  { id: "verify", label: "Tick a delivery", bound: "brick", hint: "Against a job you issued and somebody has delivered. Your tick is half of what closes it.",
    lands: "Your half of the close is recorded. The other party ticks or the job stands delivered and unconfirmed — nobody outside the two of you decides it." },
] as const;

type ActId = (typeof ACTS)[number]["id"];

/* ⛔ ROUND THREE W14 · SIX ACTS THAT ALL WROTE THE SAME THING.
   Every act produced the same local card with a different sentence under it,
   which is one act wearing six labels. This product is a record: what an act
   DOES is write a row, and the only honest confirmation is to name the rows it
   wrote. `PostCard`'s reply panel has said so in a comment since round nine —
   "what it does is WRITE A ROW and say which row" — and the composer, which is
   where five sixths of the writing happens, did not.

   So each act now returns its own set of rows, in the same storage grammar the
   Wire's own notifications are written in, and the card renders them as a
   ledger. Two of the six write MORE THAN ONE ROW, and that is the whole point:
   Ask moves a figure in the Consensus before a brick exists, and Cut mints a
   brick and its message in one transaction where neither exists without the
   other. You can see the difference between the six at a glance now, because
   the difference is in the rows and not in the adjectives. */
type Row = { table: string; key: string; what: string; href?: string };

/* ⛔ ROUND 21 · D6 · AND THE REFERENCE ROWS, WHICH ARE ROWS LIKE ANY OTHER.
   The card has named the rows an act writes since round three; naming a person
   or a job writes one more, in the same transaction, and it says so. */
function refRows(refs: Ref[]): Row[] {
  return refs.map((r) => ({
    table: "post_refs", key: refRow(r.kind, r.key).replace(/^post_refs\[|\]$/g, ""),
    what: r.kind === "member"
      ? "The person, stored as the person and not as the words you typed — rename them tomorrow and this still lands"
      : r.kind === "job"
        ? "The job, stored by its id. Follow it from the sentence to the job and on to the Clerk"
        : "The project, stored by its id",
    href: r.kind === "member" ? `/record/${r.key}` : r.kind === "job" ? `/brick/${r.key}` : `/block/${r.key}`,
  }));
}

function rowsFor(act: ActId, object: string | null, audience: string, hasTail: boolean): Row[] {
  const ID = "p-new";
  const aud = audience === "everyone" ? "everyone" : audience;
  const post: Row = {
    table: "posts", key: `${ID}, audience=${aud}`,
    what: hasTail
      ? "The post, with its deferred half stored beside it in the same row"
      : "The post itself, readable by everybody in that audience and nobody else",
  };
  switch (act) {
    case "say":
      return [post];
    case "ask":
      return [post, {
        table: "demand", key: `${ID}`,
        what: "Counted as demand before any brick exists — it moves the open-per-filled figure on the field you named",
        href: "/consensus/prices",
      }];
    case "cut":
      return [
        { table: "bricks", key: "the new code", what: "The job, minted from the conversation, open and unclaimed", href: "/market" },
        { table: "posts", key: `${ID}, brick=the new code`, what: "The message that produced it, written in the SAME transaction — neither row exists without the other" },
      ];
    case "quote":
      return [{
        table: "posts", key: `${ID}, brick=${object ?? "—"}`,
        what: "Holds the code, never a copy. When the brick moves, this moves with it",
        href: object ? `/brick/${object}` : undefined,
      }];
    case "offer":
      return [{
        table: "requests", key: `subject=${object ?? "—"}, kind=offer`,
        what: "In the issuer's inbox with one terminal decision on it. No negotiation loop and no third state",
        href: "/inbox",
      }];
    case "verify":
      return [{
        table: "bricks.approvals", key: `${object ?? "—"}.issuer`,
        what: "Your half of the close, stamped. The job stands delivered until the other party stamps theirs",
        href: object ? `/brick/${object}` : undefined,
      }];
  }
}

export function Composer({ me, openBricks, people, codes, blocks }: {
  me: string;
  openBricks: { code: string; title: string }[];
  /* ⛔ ROUND 21 · D6 · THE COMPOSER RESOLVES WHAT THE WRITER WILL RESOLVE.
     `lib/mentions.ts` is one rule with two readers — this one shows what a post
     will name BEFORE the press, `/api/post` stores it after. The sets come from
     the same record the identity tables were seeded from, and `D1`'s checker
     asserts those two agree in both directions, which is what makes showing it
     first honest rather than a guess. */
  people: { handle: string; name: string; work: boolean }[];
  codes: string[];
  blocks: string[];
}) {
  const [act, setAct] = React.useState<ActId>("say");
  const [body, setBody] = React.useState("");
  const [object, setObject] = React.useState<string | null>(null);
  const [audience, setAudience] = React.useState("everyone");
  const [deferred, setDeferred] = React.useState("");
  const reduced = useReducedMotion();
  /* The feed is the subject, so the composer is one line until you reach for it.
     Threads does the same with a floating button; a line reads better here
     because it also says what you are about to write. */
  const [open, setOpen] = React.useState(false);
  /* ⛔ ROUND NINE · THIS BUTTON WAS A PICTURE OF A BUTTON.
     It had no `onClick`, no `href` and no `type="submit"` — six declared acts,
     an audience selector, a fold splitter and a deferred channel, all feeding a
     control that did nothing. The composer had never once posted.

     It posts now, and what it posts appears where the reader is already looking:
     directly under the composer, which is the top of the feed. And it says what
     the act DID, because six acts that all read "posted" are one act with six
     labels. */
  const [posted, setPosted] = React.useState<null | {
    act: ActId; body: string; deferred: string; object: string | null; audience: string;
    refs: Ref[]; words: Words[];
  }>(null);

  /* ⛔ ROUND 21 · D6 · WHAT THIS POST WILL NAME, READ OFF THE TEXT AS IT IS
     TYPED. Round fifteen's rule: the consequence is the label — a control says
     what it will take before you press it, counted, against what is on screen. */
  const [picking, setPicking] = React.useState(false);
  const [q, setQ] = React.useState("");
  const known: Known = React.useMemo(() => ({
    members: people.map((x) => x.handle),
    jobs: codes,
    projects: blocks,
    tagIntoWork: Object.fromEntries(people.map((x) => [x.handle, x.work])),
  }), [people, codes, blocks]);

  const current = ACTS.find((a) => a.id === act)!;
  /* ⛔ ROUND 21 · D5 · a write that can be refused needs somewhere to say so. */
  const [saving, setSaving] = React.useState(false);
  const [refused, setRefused] = React.useState<string | null>(null);
  const needsObject = current.bound !== null;
  const firstPara = body.split("\n\n")[0] ?? "";
  const words = firstPara.trim() ? firstPara.trim().split(/\s+/).length : 0;
  const overFold = words > FOLD_WORDS;

  const written = [body, deferred].filter((x) => x.trim()).join("\n\n");
  const names = plan(written, known);

  const card = posted ? <Posted key="posted" me={me} p={posted} onClear={() => setPosted(null)} /> : null;

  if (!open) {
    return (
      <>
      <button type="button" onClick={() => setOpen(true)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 12,
          padding: "14px 18px", borderBottom: "1px solid var(--color-line)",
          background: "var(--color-surface)", textAlign: "left",
        }}>
        <Avatar handle={me} size={34} />
        <span style={{ flex: 1, fontSize: 15, color: "var(--color-ink-3)" }}>Say something, ask for something, or offer to fill a job</span>
        <span style={{
          /* white on #ff4d2e is 3.31:1 — ink on the same ground is 5.5 */
          height: 34, padding: "0 16px", borderRadius: "var(--r-xs)", background: "var(--color-brand)", color: "var(--color-ink)",
          fontSize: 13, fontWeight: 700, display: "grid", placeItems: "center", flex: "0 0 auto",
        }}>Say something</span>
      </button>
      {card}
      </>
    );
  }

  return (
    <>
    <div style={{ borderBottom: "1px solid var(--color-line)", background: "var(--color-surface)" }}>
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--color-line-2)", overflowX: "auto" }}>
        {ACTS.map((a) => (
          <button type="button" key={a.id} onClick={() => { setAct(a.id); if (!a.bound) setObject(null); }}
            title={a.hint}
            style={{
              padding: "8px 12px", fontSize: 11.5, whiteSpace: "nowrap",
              fontWeight: act === a.id ? 560 : 450,
              color: act === a.id ? "var(--color-ink)" : "var(--color-ink-3)",
              borderBottom: act === a.id ? "2px solid var(--color-ink)" : "2px solid transparent",
              transition: "color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
            }}>
            {a.label}
            {a.bound && <span className="micro" style={{ marginLeft: 6, color: "var(--color-ink-3)" }}>· {a.bound}</span>}
          </button>
        ))}
      </div>

      <div style={{ padding: "12px 14px", display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 10 }}>
        <Avatar handle={me} size={28} />
        <div style={{ display: "grid", gap: 9, minWidth: 0 }}>
          <Micro style={{ color: "var(--color-ink-3)" }}>{current.hint}</Micro>

          {needsObject && (
            <div style={{ display: "grid", gap: 5 }}>
              <select value={object ?? ""} onChange={(e) => setObject(e.target.value || null)}
                style={{ minHeight: 32, border: 0, background: "var(--color-sunk)", padding: "0 12px", fontSize: 13, borderRadius: "var(--r-pill)" }}>
                <option value="">Name the {current.bound} this acts on —</option>
                {openBricks.map((b) => <option key={b.code} value={b.code}>{b.code} · {b.title}</option>)}
              </select>
            </div>
          )}

          <textarea
            value={body} onChange={(e) => setBody(e.target.value)}
            placeholder={act === "ask" ? "What do you want, and what will you pay for it?" : "Say it."}
            rows={3}
            style={{ resize: "vertical", fontSize: 13, lineHeight: 1.55, border: "1px solid var(--color-line)", padding: "8px 10px", background: "var(--color-surface)", minHeight: 60 }}
          />

          <AnimatePresence initial={false}>
            {overFold && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                transition={{ duration: reduced ? 0 : 0.2, ease: [0, 0, 0.2, 1] }} style={{ overflow: "hidden" }}
              >
                <div style={{ borderLeft: "2px solid var(--color-ink)", background: "var(--color-sunk)", padding: "8px 10px", display: "grid", gap: 4 }}>
                  <Micro style={{ color: "var(--color-ink)" }}>
                    {words} words in the opening paragraph — the ceiling above the fold is {FOLD_WORDS}
                  </Micro>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                    The tail moves to the deferred channel.
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <textarea
            value={deferred} onChange={(e) => setDeferred(e.target.value)}
            placeholder="The deferred half — the detail, the caveat, the sample size. Optional."
            rows={2}
            style={{ resize: "vertical", fontSize: 13, lineHeight: 1.55, border: "1px dashed var(--color-line)", padding: "7px 10px", background: "var(--color-paper)", color: "var(--color-ink-2)" }}
          />

          {/* ⛔ ROUND 21 · D6 · WHAT THIS POST WILL NAME, AND WHAT WILL STAY AS
              WORDS — BEFORE THE PRESS. Round fifteen: the consequence is the
              label. `D2`'s PROSE class is 4 posts in the record that name a job
              in a sentence nothing can resolve; this is the line that stops the
              fifth being written by accident.
              MOTION SOURCE · the disclosure collapse, motion://examples/react/exit-animation
              (MotionScore S) — the same height/opacity enter and exit the fold
              notice above uses, because it is the same kind of thing appearing. */}
          <AnimatePresence initial={false}>
            {(names.refs.length > 0 || names.words.length > 0) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                transition={{ duration: reduced ? 0 : 0.2, ease: [0, 0, 0.2, 1] }} style={{ overflow: "hidden" }}
              >
                <div style={{ display: "grid", gap: 5, paddingTop: 1 }}>
                  {names.refs.length > 0 && (
                    <div style={{ display: "flex", gap: 7, alignItems: "baseline", flexWrap: "wrap" }}>
                      <Micro style={{ color: "var(--color-ink-3)" }}>
                        This post names {names.refs.length}
                      </Micro>
                      {names.refs.map((r) => (
                        <span key={`${r.kind}-${r.key}`} className="named" style={{ fontSize: 11.5 }}>
                          {r.kind === "member" ? `@${r.key}` : <span className="fig">{r.key}</span>}
                        </span>
                      ))}
                      {/* ⛔ NO LEADING SEPARATOR. `WireClock.tsx` wrote this fault
                          down once already — "the reach clause carried its own
                          leading ·, and at 390 the band wraps, so the second
                          line opened on a bullet with nothing before it" — and
                          the first version of this line committed it again,
                          found by looking at 390 rather than by a gate. */}
                      <Micro style={{ color: "var(--color-ink-3)" }}>
                        stored as {names.refs.length === 1 ? "a row" : "rows"}, not as words
                      </Micro>
                    </div>
                  )}
                  {names.words.map((w) => (
                    <span key={w.typed} style={{ fontSize: 11.5, lineHeight: 1.45, color: "var(--color-ink-2)", borderLeft: "2px solid var(--color-line)", paddingLeft: 8 }}>
                      <b className="fig" style={{ fontWeight: 700 }}>{w.typed}</b> {w.why}.
                    </span>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center", position: "relative" }}>
              {/* ⛔ ROUND 21 · D6 · NAMING SOMEBODY IS A CONTROL, NOT A SYNTAX.
                  refero screen 76eab7dd-1e39-4dce-9832-4c3b21e4239f (Cushion):
                  a `⊕ Tag someone` button in the composer's own footer row,
                  opening a people search directly under itself. **A feature you
                  can only reach by knowing that `@` does something is not
                  shipped** — `npm run reach`'s rule, and the argument this file's
                  own Analyst tag made one component over.
                  ⚑ AND THE TEXT STAYS THE TRUTH: the control writes the handle
                  into the box you can still edit, exactly as `PostCard`'s does.
                  Typing it yourself works because the writer reads the SENTENCE,
                  never this control's state. */}
              <button type="button" onClick={() => { setPicking((v) => !v); setQ(""); }}
                aria-expanded={picking} className="name-go">
                <span aria-hidden style={{ fontSize: 13, lineHeight: 1 }}>+</span> Name someone
              </button>
              <AnimatePresence>
                {picking && (
                  /* MOTION SOURCE · motion://examples/react/base-menu — "Base UI:
                     Dropdown menu", MotionScore S. Its exact numbers: the popup
                     mounts under AnimatePresence at opacity 0 / scale 0.85, lands
                     at 1 / 1 over 0.2s and leaves the way it came, with
                     willChange on transform and opacity; the rows highlight on
                     hover AND on focus and press to 0.95. The package is its
                     harness, not its motion — this is a plain element with those
                     five numbers on it. */
                  <motion.div className="name-pop"
                    initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }} transition={{ duration: reduced ? 0 : 0.2 }}
                    style={{ willChange: "transform, opacity" }}>
                    <input autoFocus value={q} onChange={(e) => setQ(e.target.value)}
                      placeholder="Search people and jobs…" aria-label="Search people and jobs"
                      className="name-q" />
                    <div className="name-list">
                      {people.filter((x) => !q || x.handle.includes(q.toLowerCase()) || x.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6).map((x) => (
                        <motion.button key={x.handle} type="button"
                          whileHover={{ backgroundColor: "var(--color-sunk)" }}
                          whileFocus={{ backgroundColor: "var(--color-sunk)" }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => { setBody((t) => `${t.trimEnd()} @${x.handle}`.trim()); setPicking(false); }}>
                          <Avatar handle={x.handle} size={18} />
                          <span className="name-who">{x.name}</span>
                          <span className="fig name-key">@{x.handle}</span>
                          {/* ⛔ §G11 · THE REFUSAL SAYS WHAT WOULD MAKE IT PASS,
                              and it says it BEFORE the press rather than after. */}
                          {!x.work && <span className="name-no">speech only</span>}
                        </motion.button>
                      ))}
                      {openBricks.filter((bk) => !q || bk.code.toLowerCase().includes(q.toLowerCase()) || bk.title.toLowerCase().includes(q.toLowerCase())).slice(0, 4).map((bk) => (
                        <motion.button key={bk.code} type="button"
                          whileHover={{ backgroundColor: "var(--color-sunk)" }}
                          whileFocus={{ backgroundColor: "var(--color-sunk)" }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => { setBody((t) => `${t.trimEnd()} ${bk.code}`.trim()); setPicking(false); }}>
                          <span className="fig name-key" style={{ fontWeight: 700 }}>{bk.code}</span>
                          <span className="name-who">{bk.title}</span>
                        </motion.button>
                      ))}
                    </div>
                    <span className="name-foot">
                      A name goes in as the thing itself. Tagging somebody beside a job needs their consent; saying their name does not.
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
              <Micro>Audience</Micro>
              <select value={audience} onChange={(e) => setAudience(e.target.value)}
                style={{ minHeight: 32, border: "1px solid var(--color-line)", background: "transparent", padding: "0 6px", fontSize: 11.5, borderRadius: 0 }}>
                <option value="everyone">Everybody</option>
                <option value="assurance">The Assurance Room</option>
                <option value="the-bench">The Bench</option>
                <option value="reorg">Reorg</option>
              </select>
            </div>
            {/* ⛔ ROUND 21 · D5 · THIS IS THE LAST INCH, AND IT IS THE ONLY
                THING THAT WAS MISSING. The composer was never a mock — 357
                lines, six acts, the object binding each one requires, a live
                fold reading against the twenty-word ceiling. **What it did not
                do was write a row.**

                ⚑ AND THE FAILURE PATH IS PART OF THE ACT, NOT A POLISH ITEM:
                if the write is refused the member's words STAY IN THE BOX, the
                refusal says what happened in one sentence, and nothing renders
                as if it had saved. */}
            <Btn tone="solid" size="sm" disabled={saving || !body.trim() || (needsObject && !object)}
              onClick={async () => {
                if (!body.trim() || (needsObject && !object)) return;
                setSaving(true); setRefused(null);
                const r = await fetch("/api/post", {
                  method: "POST", headers: { "content-type": "application/json" },
                  body: JSON.stringify({ act, body: body.trim(), deferred: deferred.trim(), object, audience }),
                }).catch(() => null);
                setSaving(false);
                if (!r || !r.ok) {
                  const said = r ? (await r.json().catch(() => ({}))).error : null;
                  setRefused(said ?? "the record could not be reached — nothing was written");
                  return;   /* the words stay in the box */
                }
                /* ⚑ THE CARD REPORTS THE WRITER'S ANSWER, NOT THE PREVIEW'S.
                   They are one rule and they agree — and if they ever did not,
                   the half that wrote the rows is the half that is true. */
                const said = await r.json().catch(() => ({} as { refs?: Ref[]; words?: Words[] }));
                setPosted({
                  act, body: body.trim(), deferred: deferred.trim(), object, audience,
                  refs: said.refs ?? names.refs, words: said.words ?? names.words,
                });
                setBody(""); setDeferred(""); setObject(null); setOpen(false);
                /* ⛔ ROUND THREE W14 · "the lens counts read 72 / 112 / 112
                   before and after". A tab that posts and leaves every figure
                   on the page untouched has not posted. The counts listen for
                   this — see `LensTabs` — so the number beside the lens you
                   wrote into goes up by one, and comes back down if you take
                   the post down. This event HAS a listener; an event with none
                   is the same fault in a different costume. */
                window.dispatchEvent(new CustomEvent("pantara:posted", { detail: { audience } }));
              }}>
              {saving ? "Posting…" : needsObject && !object ? `Name a ${current.bound} first` : current.label}
            </Btn>
            {/* ⛔ ONE SENTENCE, WHERE THE PRESS WAS. A refusal in a toast is a
                refusal a member reads after they have looked away, and the four
                acts that do not write yet say so HERE rather than by doing
                nothing — an act that silently ignores a press is how an act
                comes back as a bug report. */}
            {refused && <span className="cmp-refused">{refused}</span>}
          </div>
        </div>
      </div>
    </div>
    {card}
    </>
  );
}

const AUDIENCE_LABEL: Record<string, string> = {
  everyone: "Everybody",
  assurance: "The Assurance Room",
  "the-bench": "The Bench",
  reorg: "Reorg",
};

/* What you just wrote, rendered as the wire renders it — the opening paragraph
   above the fold, the tail behind the deferred channel, and one line saying
   what the act moved. The line is the point: six acts that all confirm with the
   word "posted" are one act wearing six labels. */
function Posted({ me, p, onClear }: {
  me: string;
  p: { act: ActId; body: string; deferred: string; object: string | null; audience: string;
       refs: Ref[]; words: Words[] };
  onClear: () => void;
}) {
  const [showTail, setShowTail] = React.useState(false);
  const reduced = useReducedMotion();
  const spec = ACTS.find((a) => a.id === p.act)!;
  const paras = p.body.split("\n\n").filter(Boolean);
  /* ⛔ ROUND 21 · D6 · THE REFERENCE ROWS ARE ROWS, AND THEY WERE WRITTEN IN
     THE SAME TRANSACTION AS THE POST — `/api/post` does both inside `tx()`, so
     the card's own sentence ("in one transaction") is now literally true of
     more than one table. */
  const rows = [...rowsFor(p.act, p.object, p.audience, !!p.deferred), ...refRows(p.refs)];
  const head = paras[0] ?? p.body;
  const tail = [...paras.slice(1), p.deferred].filter(Boolean).join("\n\n");

  return (
    <motion.article
      initial={reduced ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.28, ease: [0, 0, 0.2, 1] }}
      style={{
        borderBottom: "1px solid var(--color-line)", background: "var(--color-surface)",
        borderLeft: "3px solid var(--color-brand)", padding: "14px 18px 14px 15px",
        display: "grid", gridTemplateColumns: "34px minmax(0,1fr)", gap: 12,
      }}
    >
      <Avatar handle={me} size={34} />
      <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <MemberName handle={me} size={13} />
          <Chip>{spec.label}</Chip>
          {p.object && <Fig value={p.object} size={11.5} />}
          <Micro style={{ color: "var(--color-ink-3)", marginLeft: "auto" }}>
            {AUDIENCE_LABEL[p.audience] ?? p.audience} · now
          </Micro>
        </div>

        <p style={{ fontSize: 15, lineHeight: 1.55, whiteSpace: "pre-wrap", margin: 0 }}>{head}</p>

        {tail && (
          <>
            <button type="button" onClick={() => setShowTail((v) => !v)} style={{ justifySelf: "start" }}>
              <Micro style={{ color: "var(--color-ink-2)", fontWeight: 650 }}>
                {showTail ? "Fold the rest back" : "The deferred half"}
              </Micro>
            </button>
            <AnimatePresence initial={false}>
              {showTail && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: reduced ? 0 : 0.2, ease: [0, 0, 0.2, 1] }}
                  style={{ overflow: "hidden" }}
                >
                  <p style={{ fontSize: 13, lineHeight: 1.6, color: "var(--color-ink-2)", whiteSpace: "pre-wrap", margin: 0, borderLeft: "2px dashed var(--color-line)", paddingLeft: 10 }}>{tail}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {/* ⛔ ROUND THREE W14 · THE ROWS, NOT AN ADJECTIVE. */}
        <div style={{ background: "var(--color-sunk)", padding: "9px 11px", display: "grid", gap: 8 }}>
          <span style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <Seal size={11} />
            <span style={{ fontSize: 11.5, lineHeight: 1.5, color: "var(--color-ink-2)" }}>{spec.lands}</span>
          </span>
          <span style={{ display: "grid", gap: 6, paddingTop: 2, borderTop: "1px solid var(--color-line-2)" }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--color-ink-3)", paddingTop: 5 }}>
              {rows.length === 1 ? "The row it wrote" : `The ${rows.length} rows it wrote, in one transaction`}
            </span>
            {rows.map((r, i) => {
              const inner = (
                <span style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: 9, alignItems: "baseline" }}>
                  <span className="fig" style={{ fontSize: 10, fontWeight: 700, color: "var(--color-ink)", whiteSpace: "nowrap" }}>
                    {r.table}<span style={{ color: "var(--color-ink-3)", fontWeight: 550 }}>[{r.key}]</span>
                  </span>
                  <span style={{ fontSize: 11.5, lineHeight: 1.45, color: "var(--color-ink-2)" }}>{r.what}</span>
                </span>
              );
              return r.href
                ? <Link key={i} href={r.href} className="hoverable">{inner}</Link>
                : <span key={i}>{inner}</span>;
            })}
          </span>
        </div>

        {/* ⛔ AND WHAT DID NOT BECOME A ROW SAYS SO HERE TOO. A post that
            quietly dropped a name would be `D2`'s PROSE class growing by one
            with nobody told. */}
        {p.words.map((w) => (
          <span key={w.typed} style={{ fontSize: 11.5, lineHeight: 1.45, color: "var(--color-ink-2)", borderLeft: "2px solid var(--color-line)", paddingLeft: 8 }}>
            <b className="fig" style={{ fontWeight: 700 }}>{w.typed}</b> {w.why} — it is in the post as words.
          </span>
        ))}

        <button type="button" onClick={() => { onClear(); window.dispatchEvent(new CustomEvent("pantara:unposted")); }} style={{ justifySelf: "start" }}>
          <Micro style={{ color: "var(--color-ink-3)" }}>Take it down</Micro>
        </button>
      </div>
    </motion.article>
  );
}
