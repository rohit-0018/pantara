"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Tally, Burst, Opener } from "./react";
import { Avatar } from "./Picture";
import { PostImage } from "./PostImage";
import { Micro, Fig, Money, Chip, Seal, MemberName, StateMark, Btn, Chev } from "./prim";
import { DOMAIN_HUE, SURFACE_HUE } from "@/lib/palette";
import { LineChart, StackedBars, Flow } from "./charts";
import { JoinFlash } from "./Authored";
import { Named } from "./Named";
import { ago, date, totalGbp, until } from "@/lib/fmt";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import type { AnalystTurn, Post, PostRef, Brick, ChartSpec } from "@/lib/types";
import { type Scope, answerFor, rowsIn, scopeLine } from "@/lib/ask";

/* MOTION SOURCE · the disclosure collapse.
   An element mounts and unmounts under AnimatePresence, animating height and
   opacity in and out: Motion's exit-animation pattern, motion://examples/react/exit-animation (MotionScore S),
   with `initial`/`animate`/`exit` set as that example sets them. AT REST the
   closed state renders nothing and the open state renders its full height in
   the served markup; the animation is the transition between them and under
   `prefers-reduced-motion` it collapses to an instant swap. */

export interface FeedPost {
  post: Post;
  atRest: string;
  onDemand?: string;
  brick?: {
    code: string; title: string; state: Brick["state"]; domain: Brick["domain"];
    gbp: number; deadline: number; opens: number; verified: boolean;
  };
  /** §AG9 · a post can name a project as well as a job. */
  block?: {
    id: string; name: string; domain: Brick["domain"];
    total: number; done: number; ready: number; waiting: number; gbp: number;
  };
  replies: number;
  /** ⛔ ROUND THREE W9 · the rows, not just the count. `repliesTo` returned
      them and the page threw them away, so a rule ran from every avatar on the
      tab to nothing. */
  replyRows?: { id: string; author: string; body: string; at: number; likes: number; refs?: PostRef[] }[];
  joined?: string[];
  aboveFold: boolean;
  liked: boolean;
  society?: string;
  image?: boolean;
  imageHue?: { solid: string; room: string; deep: string };
}

/* ⛔ ROUND 26 · K4 · `asker` travels from the Wire rather than being looked up
   here — a card is a client component and cannot ask the session. */
export function PostCard({ p, served, asker }: { p: FeedPost; served: number; asker: string }) {
  const [open, setOpen] = React.useState(false);
  /* ─── ROUND 21 · D7 · THE LIKE LEAVES THE BROWSER ─────────────────────────
     ⛔ **THIS WAS `setLiked((l) => !l)` AND THE FIGURE WAS `p.post.likes.length
     + (liked && !p.liked ? 1 : 0)`** — *arithmetic wearing a measurement's
     clothes, which is the exact fault round three killed the "seen" figure
     for.* **The count on screen is now the count of rows the server returned**,
     never this component's opinion of it: a press that fails cannot leave a
     number behind that no row supports. */
  const [liked, setLiked] = React.useState(p.liked);
  const [likes, setLikes] = React.useState(p.post.likes.length);
  const [likeSaving, setLikeSaving] = React.useState(false);
  const [likeRefused, setLikeRefused] = React.useState<string | null>(null);
  const [act, setAct] = React.useState<"reply" | "quote" | "offer" | null>(null);
  /* ⛔ ROUND 21 · D7 · WHAT WAS SENT, AND WHETHER IT WAS WRITTEN. The panel used
     to confirm all three acts with one green block reading "Written · under your
     name". **A reply is a row now and a quote and an offer are not** — and a
     surface where one act persists and two lie, with nothing telling them apart,
     is the worst state this round could leave. */
  const [sent, setSent] = React.useState<null | { line: string; row?: string; written: boolean; why?: string }>(null);
  const [replies, setReplies] = React.useState(p.replies);
  /* §M8 · the Analyst's answer to a tag, held beside the row that tagged it */
  const [answer, setAnswer] = React.useState<AnalystTurn | null>(null);
  const [answerScope, setAnswerScope] = React.useState("");
  const [allReplies, setAllReplies] = React.useState(false);
  const reduced = useReducedMotion();
  const thread = p.replyRows ?? [];
  const SHOWN = 2;
  const shownThread = allReplies ? thread : thread.slice(0, SHOWN);
  const house = !!p.post.house;
  const KIND_VERB: Record<Post["kind"], string | null> = {
    say: null, ask: "asked", cut: "cut a brick", quote: "quoted", offer: "offered to fill", verify: "ticked it off",
  };
  const verb = KIND_VERB[p.post.kind];

  return (
    /* ⛔ §M8 · THE AUDIENCE IS ON THE ELEMENT. It decides which record the
       Analyst may read when it is tagged here, so it is a fact about the post
       rather than a detail of the composer — and a rule that only exists
       inside a closure cannot be checked from outside it. */
    <article data-audience={p.post.audience} style={{
      display: "grid", gridTemplateColumns: "38px minmax(0,1fr)", gap: 12,
      /* ⛔ ROUND 14 · S3 · A FEED IS MOSTLY AIR IN EVERY REFERENCE AND THIS
         ONE WAS NOT. 16/14 top and bottom on a row whose content is two lines
         of type packs the column; `npm run measure` reads /wire's whitespace
         share as the LOWEST of any text surface in the product. The row keeps
         its hairline — that is what makes it a feed rather than a list of cards
         — and gains the space between rows that a hairline is supposed to
         separate. */
      padding: "22px 18px 20px", borderBottom: "1px solid var(--color-line-2)",
      position: "relative",
      ...(house ? { borderLeft: "2px solid var(--color-house)", background: "var(--color-surface)" } : {}),
    }}>
      {/* Threads' thread line: the author's mark, and a rule running down from it
          through everything the post carries. It is what makes a column of posts
          read as a column rather than a list of boxes.

          ⛔ ROUND THREE W9 · IT RAN FROM 42 OF 42 AVATARS TO NOTHING. A rule
          under a face is a promise that there is a conversation below it, and
          on this tab there almost never was. It is drawn now only when the post
          actually carries a thread, and the replies hang off it — which is the
          composition it was borrowed for in the first place. Source: Peerlist's
          post page, refero screen 0b6fc990-6e66-483a-ab02-bb41901dcb47 — the
          reply is the same row at two thirds the size, indented under the thing
          it answers, and nothing else changes. */}
      <div style={{ display: "grid", gap: 8, justifyItems: "center", minWidth: 0 }}>
        <Avatar handle={p.post.author} size={38} title />
        {thread.length > 0 && (
          <span aria-hidden style={{ width: 2, flex: 1, borderRadius: 1, background: "var(--color-line-2)", minHeight: 8 }} />
        )}
      </div>
      <div style={{ display: "grid", gap: 7, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <MemberName handle={p.post.author} size={13} bold square={false} />
          <span className="fig" style={{ fontSize: 11.5, color: house ? "var(--color-house)" : "var(--color-ink-3)" }}>@{p.post.author}</span>
          {verb && <Micro as="span" style={{ color: "var(--color-ink-3)" }}>{verb}</Micro>}
          {/* ⛔ ROUND 21 · D8 · THE AGE IS READ AGAINST THE INSTANT THE PAGE WAS
              SERVED, PASSED IN. `ago()` defaults to the present, and the present
              on the server is not the present on the client — on a post written
              seconds ago that is a hydration mismatch waiting for a minute
              boundary to fall between the two renders. One clock, sent down with
              the rows it measures. */}
          <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{ago(p.post.at, served)}</span>
          {p.society && <Chip tone="house" title="Posted to one room.">{p.society}</Chip>}
        </div>

        {/* ⛔ ROUND 21 · D6 · THE POST'S PROSE, WITH WHAT IT NAMES DRAWN FROM
            THE ROW. `Named` links only what `post_refs` holds — a handle that
            resolved to nobody stays as words on screen exactly as it stayed as
            words in the record. */}
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, maxWidth: "68ch" }}>
          <Named text={p.atRest} refs={p.post.refs} />
        </p>

        {/* The deferred channel: on demand. The post is whole without it. */}
        {p.onDemand && (
          <div style={{ display: "grid", gap: 5 }}>
            <button type="button" onClick={() => setOpen((o) => !o)} style={{ width: "fit-content", display: "inline-flex", gap: 6, alignItems: "center" }} aria-expanded={open}>
              <span style={{ color: "var(--color-ink-3)", display: "inline-flex" }}><Chev open={open} /></span>
              <Micro as="span" style={{ color: "var(--color-ink-2)" }}>{open ? "Less" : "The rest of it"}</Micro>
            </button>
            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.2, ease: [0.4, 0, 0.2, 1] }} style={{ overflow: "hidden" }}
                >
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--color-ink-2)", maxWidth: "70ch", paddingLeft: 10, borderLeft: "1px solid var(--color-line)" }}>
                    <Named text={p.onDemand} refs={p.post.refs} />
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {p.post.chart && <ChartBlock spec={p.post.chart} />}

        {p.post.outsideEvent && (
          <div style={{ border: "1px solid var(--color-line)", padding: "9px 11px", display: "grid", gap: 5 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
              <Micro>{p.post.outsideEvent.source}</Micro>
              <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{p.post.outsideEvent.instrument}</span>
            </div>
            <span style={{ fontSize: 13 }}>{p.post.outsideEvent.headline}</span>
            {p.joined && p.joined.length > 0 ? (
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center" }}>
                <Micro style={{ color: "var(--color-ink-3)" }}>Joined to</Micro>
                {p.joined.slice(0, 6).map((c) => (
                  <Link key={c} href={`/brick/${c}`}><Fig value={c} size={10} /></Link>
                ))}
              </div>
            ) : (
              <Micro style={{ color: "var(--color-ink-3)" }}>
                No job names this instrument, so nothing is drawn.
              </Micro>
            )}
          </div>
        )}

        {p.image && <PostImage seed={p.post.id} height={158} letters={p.brick?.domain ?? ""} hue={p.imageHue ?? { solid: "var(--color-brand)", room: "var(--color-brand-soft)", deep: "var(--color-brand-deep)" }} />}

        {p.brick && <BrickAttachment b={p.brick} kind={p.post.kind} price={p.post.price} deadline={p.post.deadline} />}
        {p.block && <BlockAttachment b={p.block} />}

        {/* ⛔ §AA1 · these three were labelled actions that did nothing. He named
            quote specifically. Each now opens what it says it opens, writes
            what it says it writes, and says where the row went. */}
        {/* ⛔ ROUND THREE W3 · 102 SIXTEEN-PIXEL TARGETS AT 390. Every action on
            every post was the glyph and nothing else — no padding, no hit-box,
            no pressed ground — and the like mark was ELEVEN pixels. The glyphs
            keep their size, because the row is meant to be quiet; the buttons
            around them are 40px tall in `globals.css`, with a ground that
            appears under the finger. Spacing moved from an 18px gap into the
            padding, so the row looks the same and can be hit. */}
        <div className="act-row" style={{ display: "flex", gap: 2, alignItems: "center", paddingTop: 2, marginLeft: -10 }}>
          <Act label="reply" count={replies} on={act === "reply"} onClick={() => setAct(act === "reply" ? null : "reply")} />
          <button type="button" disabled={likeSaving} aria-busy={likeSaving}
            onClick={async () => {
              setLikeSaving(true); setLikeRefused(null);
              const r = await fetch("/api/like", {
                method: "POST", headers: { "content-type": "application/json" },
                body: JSON.stringify({ post: p.post.id }),
              }).catch(() => null);
              setLikeSaving(false);
              if (!r || !r.ok) {
                /* ⛔ NOTHING MOVES ON A REFUSAL. A mark that flips and a number
                   that rises while the row was never written is the optimistic
                   lie this row exists to delete. */
                const said = r ? (await r.json().catch(() => ({}))).error : null;
                setLikeRefused(said ?? "the record could not be reached — nothing changed");
                return;
              }
              const got = await r.json();
              setLiked(!!got.liked); setLikes(Number(got.count));
            }}
            style={{ display: "inline-flex", gap: 7, alignItems: "center" }} aria-pressed={liked}
            aria-label={liked ? "Remove your like" : "Like this"}>
            <Burst on={liked} tint="var(--color-brand)">
              <span style={{
                width: 13, height: 13, borderRadius: 3.5,
                border: `1.5px solid ${liked ? "var(--color-brand)" : "var(--color-ink-3)"}`,
                background: liked ? "var(--color-brand)" : "transparent", display: "block",
                transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), border-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
              }} />
            </Burst>
            <Tally value={likes} tone={liked ? "var(--color-brand-ink)" : "var(--color-ink-3)"} />
          </button>
          <Act label="quote" on={act === "quote"} onClick={() => setAct(act === "quote" ? null : "quote")} />
          {p.brick && <Act label="offer to fill" on={act === "offer"} onClick={() => setAct(act === "offer" ? null : "offer")} />}
          {/* ⛔ ROUND THREE W10 · "SEEN" WAS ARITHMETIC WEARING A MEASUREMENT'S
              CLOTHES: replies x 37 + likes x 11 + 42, which made the first six
              posts read 153, 87, 87, 54, 54, 153 — two pairs of unrelated posts
              with identical counts, because the formula had two inputs and one
              of them shared a factor. This product does not measure who looked
              at a post and will not pretend to. Where a post names a job it
              shows that job's OPENS, which is a row the record actually holds,
              and where it names nothing it shows nothing. */}
          {likeRefused && <span className="cmp-refused" style={{ marginLeft: 6 }}>{likeRefused}</span>}
          {p.brick && (
            <Link href={`/brick/${p.brick.code}`} style={{ marginLeft: "auto" }}>
              <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                <b style={{ fontWeight: 700, color: "var(--color-ink-2)" }}>{p.brick.opens}</b> opens on {p.brick.code}
              </span>
            </Link>
          )}
        </div>

        <AnimatePresence initial={false}>
          {act && (
            <motion.div
              initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
              transition={{ duration: 0.26, ease: [0.26, 0.02, 0.23, 0.94] }}
              style={{ overflow: "hidden" }}
            >
              <ActPanel
                asker={asker}
                act={act} post={p}
                onSend={(v, a, sc) => {
                  setSent(v); setAnswer(a ?? null); setAnswerScope(sc ?? ""); setAct(null);
                  if (v.written) setReplies((n) => n + 1);
                }}
                onCancel={() => setAct(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ⛔ ROUND THREE W9 · THE THREAD. Peerlist's composition, refero screen
            0b6fc990-6e66-483a-ab02-bb41901dcb47: the reply is the same row at
            two thirds the scale, hung under the post, name and clock on one
            line and the words under them. Two at rest and the rest on a
            control, because a post with nine replies should not be nine times
            as tall as its neighbour before anybody asks. */}
        {thread.length > 0 && (
          <div style={{ display: "grid", gap: 0, marginTop: 2 }}>
            {shownThread.map((r) => (
              <div key={r.id} style={{ display: "grid", gridTemplateColumns: "22px minmax(0,1fr)", gap: 9, padding: "8px 0 8px 0", alignItems: "start" }}>
                <Avatar handle={r.author} size={20} title />
                <div style={{ display: "grid", gap: 3, minWidth: 0 }}>
                  <span style={{ display: "flex", alignItems: "baseline", gap: 7, flexWrap: "wrap" }}>
                    <MemberName handle={r.author} size={11.5} bold square={false} />
                    <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{ago(r.at, served)}</span>
                  </span>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "var(--color-ink-2)", maxWidth: "62ch" }}>
                    <Named text={r.body} refs={r.refs} />
                  </p>
                </div>
              </div>
            ))}
            {thread.length > SHOWN && (
              <button type="button" onClick={() => setAllReplies((v) => !v)}
                style={{ width: "fit-content", marginLeft: 31, padding: "4px 0" }} aria-expanded={allReplies}>
                <Micro as="span" style={{ color: "var(--color-ink-2)" }}>
                  {allReplies ? "Fewer replies" : `The other ${thread.length - SHOWN} ${thread.length - SHOWN === 1 ? "reply" : "replies"}`}
                </Micro>
              </button>
            )}
          </div>
        )}

        {/* the row itself, written under the post it was written against */}
        {sent && (
          <div style={{
            display: "grid", gap: 5, padding: "11px 13px", marginTop: 4,
            borderRadius: "var(--r-sm)",
            background: sent.written ? "var(--color-verified-room)" : "var(--color-sunk)",
            borderLeft: `2px solid ${sent.written ? "var(--color-verified)" : "var(--color-line)"}`,
          }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{
                fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
                color: sent.written ? "var(--color-verified-deep)" : "var(--color-ink-3)",
              }}>
                {sent.written ? "Written · under your name" : "Not written"}
              </span>
              {/* ⛔ THE ROW, NAMED. This product confirms an act by naming the row
                  it wrote — `Composer.tsx` has done it since round three and this
                  panel said "Written" and named nothing. */}
              {sent.row && <span className="fig" style={{ fontSize: 10, color: "var(--color-verified-deep)" }}>posts[{sent.row}]</span>}
              {sent.written && <span className="fig" style={{ fontSize: 10, color: "var(--color-verified-deep)", opacity: 0.8 }}>just now</span>}
            </span>
            <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--color-ink)" }}>{sent.line}</span>
            {sent.why && <span style={{ fontSize: 11.5, lineHeight: 1.45, color: "var(--color-ink-2)" }}>{sent.why}</span>}
          </div>
        )}

        {/* ⛔ §M8 · THE ANSWER LANDS IN PLACE, UNDER THE ROW THAT TAGGED IT.
            The Wire's §15 says "answers in place", and the whole reason that
            clause is in the objective is that every other product's version of
            this opens a panel somewhere else. The answer is a reply, so it is
            drawn as one — and it carries its scope line, because a figure whose
            denominator is a visibility rule has to say which rule. */}
        {answer && (
          <div className="an-ans" style={{
            ["--an-solid" as string]: SURFACE_HUE.analyst.solid,
          }}>
            <span className="an-ans-who">
              <MemberName handle="pantara" size={13} squareSize={22} noLink />
              <i>answered in place</i>
            </span>
            {answer.body.split("\n\n").map((para, i) => (
              <span key={i} className="an-ans-body">{para}</span>
            ))}
            {answer.refusal && <span className="an-ans-no">{answer.refusal}</span>}
            {answer.provenance?.length ? (
              <span className="an-ans-prov">
                {answer.provenance.map((pr) => (
                  <b key={pr.label}>{pr.label}{pr.ids.length ? ` · ${pr.ids.slice(0, 3).join(", ")}` : ""}</b>
                ))}
              </span>
            ) : null}
            <span className="an-ans-scope">{answerScope}</span>
          </div>
        )}
      </div>
    </article>
  );
}

/* What each of the three actually does. Nothing is sent anywhere — this is a
   record product, so what it does is WRITE A ROW and say which row. */
/* ⛔ §M8 · WHAT COUNTS AS A TAG. The handle, at a word boundary, case-blind —
   and `@pantara` too, because that is the house handle the product already
   writes everywhere and a member who types it means the same thing. */
const TAG = "@analyst";
const isTagged = (s: string) => /(^|\s)@(analyst|pantara)\b/i.test(s);

type Sent = { line: string; row?: string; written: boolean; why?: string };

function ActPanel({
  asker,
  act, post, onSend, onCancel,
}: {
  act: "reply" | "quote" | "offer"; post: FeedPost; asker: string;
  onSend: (v: Sent, answer?: AnalystTurn, scope?: string) => void; onCancel: () => void;
}) {
  const [v, setV] = React.useState(act === "offer" ? "" : "");
  const [price, setPrice] = React.useState(post.brick ? String(post.brick.gbp) : "");
  /* ⛔ ROUND 21 · D7 · A REPLY IS A WRITE AND THE OTHER TWO ARE NOT YET. */
  const [saving, setSaving] = React.useState(false);
  const [refused, setRefused] = React.useState<string | null>(null);
  const ready = act === "offer" ? Number(price) > 0 : v.trim().length > 1;
  /* ⛔ THE SCOPE COMES OFF THE POST, NEVER OFF A SETTING. A reply to a post
     made inside a room is a message in that room, so the Analyst tagged there
     reads that room and nothing else — the Society's §10, applied in the place
     the Wire's §15 sends it. */
  const room = post.post.audience === "everyone" ? null : post.post.audience;
  const scope: Scope = room ? { society: room } : "public";
  const tagged = isTagged(v);
  const scopeSays = room
    ? "It reads this room and nothing outside it."
    : "It reads the jobs posted in the open. Anything inside a room stays there.";

  return (
    <div style={{
      display: "grid", gap: 10, padding: 13, marginTop: 8,
      borderRadius: "var(--r-sm)", background: "var(--color-sunk)",
    }}>
      {act === "quote" && (
        <div style={{ padding: "9px 11px", borderRadius: "var(--r-xs)", background: "var(--color-surface)", borderLeft: "2px solid var(--color-line)" }}>
          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", display: "block", marginBottom: 3 }}>@{post.post.author}</span>
          <span style={{ fontSize: 13, lineHeight: 1.45, color: "var(--color-ink-2)" }}>{post.atRest.slice(0, 160)}{post.atRest.length > 160 ? "…" : ""}</span>
        </div>
      )}

      {act === "offer" && post.brick && (
        <div style={{ display: "grid", gap: 7 }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
            What you would do it for
          </span>
          <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 38, padding: "0 13px", borderRadius: "var(--r-xs)", background: "var(--color-surface)" }}>
              <span className="fig" style={{ fontSize: 13, color: "var(--color-ink-3)" }}>£</span>
              <input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))}
                aria-label="Your price" inputMode="numeric"
                style={{ width: 92, fontSize: 13, fontWeight: 650 }} className="fig" />
            </span>
            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
              asked for <span className="fig" style={{ fontWeight: 700 }}>£{post.brick.gbp.toLocaleString("en-GB")}</span>
            </span>
          </div>
        </div>
      )}

      <textarea
        value={v} onChange={(e) => setV(e.target.value)} rows={2}
        aria-label={act === "reply" ? "Your reply" : act === "quote" ? "What you want to add" : "Why you"}
        placeholder={
          act === "reply" ? "Reply to this"
          : act === "quote" ? "Say what you want to add, and this post goes with it"
          : "One line on why you, and what you have finished that is like this"
        }
        style={{
          width: "100%", resize: "vertical", minHeight: 56, padding: "10px 12px",
          borderRadius: "var(--r-xs)", background: "var(--color-surface)",
          fontSize: 13, lineHeight: 1.45, color: "var(--color-ink)",
        }}
      />

      {/* ⛔ §M8 · TAGGING THE ANALYST IN THE FEED, AND IT HAS TO BE FINDABLE.
          `npm run reach`'s own rule: a feature reachable only by somebody who
          knows it is there is not shipped — and "type @analyst" is exactly
          that. So the tag is a control, it writes the handle into the box the
          member can still edit, and the box says what tagging will read. */}
      {act === "reply" && (
        <div className="an-tag" style={{
          ["--an-room" as string]: SURFACE_HUE.analyst.room,
          ["--an-deep" as string]: SURFACE_HUE.analyst.deep,
        }}>
          <button type="button" className="an-tag-go" disabled={tagged}
            onClick={() => setV((x) => (x.startsWith(TAG) ? x : `${TAG} ${x}`.trimEnd()))}>
            {tagged ? "Tagged" : "Ask the Analyst"}
          </button>
          <span>{scopeSays}</span>
        </div>
      )}

      <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" disabled={!ready || saving} aria-busy={saving}
          /* ⛔ An agent caught this claiming more than it does: "it is on your
             own wire" when the quote appears nowhere, "it is on the thread" with
             no thread. The confirmation now says exactly what happened — the row
             is written and shown right here — and the written row is rendered
             underneath, so the sentence is true. */
          onClick={async () => {
            const line = act === "reply" ? `You replied: “${v.trim()}”`
              : act === "quote" ? `You quoted @${post.post.author}: “${v.trim()}”`
              : `You offered £${Number(price).toLocaleString("en-GB")}${v.trim() ? ` — “${v.trim()}”` : ""}`;

            /* ⛔ ROUND 21 · D7 · THE REPLY GOES THROUGH THE SAME WRITE PATH AS
               THE COMPOSER, CARRYING A PARENT. One endpoint, one viewer check,
               one refusal, one resolution of the names in it — a second write
               path for one kind of row is how one of them stops resolving. */
            if (act === "reply") {
              setSaving(true); setRefused(null);
              const r = await fetch("/api/post", {
                method: "POST", headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  act: "say", body: v.trim(),
                  parent: post.post.id, audience: post.post.audience,
                }),
              }).catch(() => null);
              setSaving(false);
              if (!r || !r.ok) {
                const said = r ? (await r.json().catch(() => ({}))).error : null;
                setRefused(said ?? "the record could not be reached — nothing was written");
                return;   /* the words stay in the box */
              }
              const got = await r.json().catch(() => ({} as { id?: string }));
              /* the question is what is left once the handle is taken out of it */
              if (tagged) {
                const ask = v.replace(/(^|\s)@(analyst|pantara)\b/gi, " ").trim();
                const turn = answerFor(ask, asker, `wire-${post.post.id}`, scope);
                onSend({ line, row: got.id, written: true }, turn, scopeLine(scope, rowsIn(scope).length));
              } else onSend({ line, row: got.id, written: true });
              return;
            }

            /* ⛔ AND THE OTHER TWO SAY THEY WROTE NOTHING, IN THE SAME BREATH AS
               THE REPLY THAT DID. `D5` made the composer's four unbuilt acts say
               so and left these two saying "Written · under your name" over
               nothing at all. */
            onSend({
              line, written: false,
              why: act === "quote"
                ? "Nothing was written. A quote carries somebody else's work into your feed at a price you set, and that needs a permission model. Round 23 owns it."
                : "Nothing was written. An offer puts one terminal decision in somebody else's inbox, and that needs a permission model. Round 23 owns it.",
            });
          }}
          style={{
            height: 34, padding: "0 16px", borderRadius: "var(--r-pill)", fontSize: 13, fontWeight: 700,
            background: ready ? "var(--color-ink)" : "var(--color-line)",
            color: ready ? "var(--color-paper)" : "var(--color-ink-3)",
            cursor: ready ? "pointer" : "default",
          }}>
          {saving ? "Writing…" : act === "reply" ? "Reply" : act === "quote" ? "Quote it" : "Send the offer"}
        </button>
        <button type="button" onClick={onCancel}
          style={{ height: 34, padding: "0 13px", borderRadius: "var(--r-pill)", fontSize: 13, fontWeight: 600, color: "var(--color-ink-3)" }}>
          Cancel
        </button>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
          {/* ⛔ THE CONSEQUENCE IS THE LABEL, AND IT HAS TO BE TRUE OF THIS ACT.
              "It goes on the record under your name" was said over all three,
              and it was true of none of them until this round. */}
          {act === "reply" ? "It becomes a row under this post, readable by everybody who can read this post."
            : act === "quote" ? "Not yet: a quote needs the permission model round 23 builds."
            : "Not yet: an offer needs the permission model round 23 builds."}
        </span>
        {refused && <span className="cmp-refused">{refused}</span>}
      </div>
    </div>
  );
}

const ACT_PATH: Record<string, string> = {
  reply: "M2.6 5.4a2 2 0 012-2h6.8a2 2 0 012 2v3.8a2 2 0 01-2 2H6.2L3.4 13.4v-2.2a2 2 0 01-.8-1.6z",
  quote: "M3 5h5v4.6c0 1.6-1 2.8-2.6 3.4M9.4 5h5v4.6c0 1.6-1 2.8-2.6 3.4",
  "offer to fill": "M8 12.8V3.6M8 3.6L5.4 6.2M8 3.6l2.6 2.6M3.4 11v1.6a1.8 1.8 0 001.8 1.8h5.6a1.8 1.8 0 001.8-1.8V11",
};

function Act({ label, count, on, onClick }: { label: string; count?: number; on?: boolean; onClick?: () => void }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} aria-expanded={on}
      className="act" style={{ display: "inline-flex", gap: 6, alignItems: "center", color: on ? "var(--color-ink)" : "var(--color-ink-3)" }}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden style={{ display: "block" }}>
        <path d={ACT_PATH[label] ?? ACT_PATH.reply} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {count !== undefined && count > 0 && <span className="fig" style={{ fontSize: 11.5 }}>{count}</span>}
    </button>
  );
}

/* §AG9 · A PROJECT ON THE FEED. It wears the dark ground a block wears
   everywhere else, so nobody has to read the words to know which of the two
   kinds of thing a post is about. */
function BlockAttachment({ b }: { b: NonNullable<FeedPost["block"]> }) {
  return (
    <Link href={`/block/${b.id}`} style={{ display: "block" }}>
      <div className="row-hover" style={{
        position: "relative", overflow: "hidden",
        background: "var(--color-brand-deep)", color: "var(--color-oink)",
        display: "grid", gap: 8, padding: "12px 14px 12px 18px",
      }}>
        <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: DOMAIN_HUE[b.domain].solid }} />
        <span style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
          <span className="fig" style={{ fontSize: 10, color: "var(--color-oink-3)" }}>{b.id}</span>
          <span style={{ fontSize: 13, fontWeight: 650, letterSpacing: "-0.015em" }}>{b.name}</span>
        </span>
        <span style={{ display: "flex", gap: 3 }}>
          {Array.from({ length: b.total }).map((_, i) => (
            <span key={i} style={{
              flex: 1, height: 6, borderRadius: 2,
              background: i < b.done ? "var(--color-verified)"
                : i < b.done + (b.total - b.done - b.waiting) ? "var(--color-oink-3)"
                : "color-mix(in srgb, var(--color-oink) 16%, transparent)",
            }} />
          ))}
        </span>
        <span style={{ display: "flex", gap: 14, fontSize: 11.5, color: "var(--color-oink-2)", flexWrap: "wrap" }}>
          <span><span className="fig" style={{ fontWeight: 650, color: "var(--color-oink)" }}>{b.done}</span> of {b.total} closed</span>
          {b.ready > 0 && <span><span className="fig" style={{ fontWeight: 650, color: "var(--color-oink)" }}>{b.ready}</span> can be taken today</span>}
          {b.waiting > 0 && <span>{b.waiting} waiting</span>}
        </span>
      </div>
    </Link>
  );
}

/* ⛔ ROUND THREE W12 · THE JOB CARD WAS GREY IN THE SAME FEED WHERE THE PROJECT
   CARD WORE ITS FIELD. `BlockAttachment` above paints `DOMAIN_HUE[domain].solid`
   down its left edge; this one painted `--color-seal` or `--color-ink-4`, and
   the field it belongs to was a grey chip in the corner. `DOMAIN_HUE` was
   imported at the top of this file and used by exactly one of the two.

   A brick is the thing this platform is MADE of, and the twelve hues are the
   product's signature — a job, a venture wall, a market filter, a chart series
   and a leaderboard row all carry the same colour. The stripe is the field's
   hue and the chip is its room tint, so a reader scrolling the feed sees which
   market a post is about before reading a word of it. The seal has not been
   thrown away: a verified brick keeps it, drawn as a second inner rule, because
   "both parties ticked this" is a different fact from "this is a Token job" and
   both belong on the card. */
function BrickAttachment({ b, kind, price, deadline }: { b: NonNullable<FeedPost["brick"]>; kind: Post["kind"]; price?: number; deadline?: number }) {
  const u = until(b.deadline);
  const hue = DOMAIN_HUE[b.domain];
  return (
    <Link href={`/brick/${b.code}`} style={{ display: "block" }}>
      <div className="row-hover" style={{
        border: "1px solid var(--color-line)", display: "grid",
        gridTemplateColumns: b.verified ? "3px 2px minmax(0,1fr)" : "3px minmax(0,1fr)",
      }}>
        <span style={{ background: hue.solid }} />
        {b.verified && <span title="Both parties ticked it." style={{ background: "var(--color-seal)" }} />}
        <div style={{ padding: "9px 11px", display: "grid", gap: 6, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ display: "inline-flex", gap: 8, alignItems: "center", minWidth: 0 }}>
              <Fig value={b.code} size={11.5} weight={560} />
              <span className="fig" style={{ fontSize: 10, fontWeight: 600, padding: "1px 4px", borderRadius: 3, background: hue.room, color: hue.deep }}>{b.domain}</span>
            </span>
            <StateMark state={b.state} showRule={false} />
          </div>
          <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{b.title}</span>
          <div style={{ display: "flex", gap: 14, alignItems: "baseline", flexWrap: "wrap" }}>
            <JoinFlash joined={false}><Money gbp={b.gbp} size={11.5} /></JoinFlash>
            {!["verified", "settled", "returned"].includes(b.state) && (
              <Micro as="span" style={{ color: "var(--color-ink-3)" }}>
                {u.overdue ? `${Math.abs(u.days)}d over` : `due in ${u.days}d`}
              </Micro>
            )}
            <Micro as="span" style={{ color: "var(--color-ink-3)" }}>
              <span className="fig" style={{ letterSpacing: 0 }}>{b.opens}</span> opens
            </Micro>
          </div>
          {kind === "quote" && (
            <Micro style={{ color: "var(--color-ink-3)" }}>
              The post stores the code, so this follows the job as it moves.
            </Micro>
          )}
        </div>
      </div>
    </Link>
  );
}

function ChartBlock({ spec }: { spec: ChartSpec }) {
  return (
    <div style={{ border: "1px solid var(--color-line)", padding: 12, background: "var(--color-paper)" }}>
      {spec.shape === "line" && <LineChart values={spec.series[0].values} labels={spec.labels} declares={spec.declares} height={72} />}
      {spec.shape === "stacked-bar" && <StackedBars labels={spec.labels} series={spec.series} declares={spec.declares} />}
      {spec.shape === "flow" && <Flow labels={spec.labels} values={spec.series[0].values} stone={spec.stone} declares={spec.declares} />}
    </div>
  );
}
