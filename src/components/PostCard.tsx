"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Tally, Burst, Views, Opener } from "./react";
import { Micro, Fig, Money, Chip, Seal, MemberName, StateMark, Btn, Chev } from "./prim";
import { IdentitySquare } from "./IdentitySquare";
import { LineChart, StackedBars, Flow } from "./charts";
import { JoinFlash } from "./Authored";
import { ago, date, totalGbp, until } from "@/lib/fmt";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import type { Post, Brick, ChartSpec } from "@/lib/types";

export interface FeedPost {
  post: Post;
  atRest: string;
  onDemand?: string;
  brick?: {
    code: string; title: string; state: Brick["state"]; domain: Brick["domain"];
    gbp: number; deadline: number; opens: number; verified: boolean;
  };
  replies: number;
  joined?: string[];
  aboveFold: boolean;
  liked: boolean;
  society?: string;
}

export function PostCard({ p }: { p: FeedPost }) {
  const [open, setOpen] = React.useState(false);
  const [liked, setLiked] = React.useState(p.liked);
  const reduced = useReducedMotion();
  const house = !!p.post.house;
  const KIND_VERB: Record<Post["kind"], string | null> = {
    say: null, ask: "asked", cut: "cut a brick", quote: "quoted", offer: "offered to fill", verify: "verified",
  };
  const verb = KIND_VERB[p.post.kind];

  return (
    <article style={{
      display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 10,
      padding: "12px 14px", borderBottom: "1px solid var(--color-line-2)",
      ...(house ? { borderLeft: "2px solid var(--color-house)", background: "var(--color-surface)" } : {}),
    }}>
      <IdentitySquare handle={p.post.author} size={28} title />
      <div style={{ display: "grid", gap: 7, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <MemberName handle={p.post.author} size={13} bold square={false} />
          <span className="fig" style={{ fontSize: 11.5, color: house ? "var(--color-house)" : "var(--color-ink-3)" }}>@{p.post.author}</span>
          {verb && <Micro as="span" style={{ color: "var(--color-ink-4)" }}>{verb}</Micro>}
          <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-4)" }}>{ago(p.post.at)}</span>
          {p.society && <Chip tone="house" title="This post's audience is one room. Same object, same record.">{p.society}</Chip>}
        </div>

        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, maxWidth: "68ch" }}>{p.atRest}</p>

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
                  <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: "var(--color-ink-2)", maxWidth: "70ch", paddingLeft: 10, borderLeft: "1px solid var(--color-line)" }}>
                    {p.onDemand}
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
              <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>{p.post.outsideEvent.instrument}</span>
            </div>
            <span style={{ fontSize: 12.5 }}>{p.post.outsideEvent.headline}</span>
            {p.joined && p.joined.length > 0 ? (
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center" }}>
                <Micro style={{ color: "var(--color-ink-3)" }}>Joined to</Micro>
                {p.joined.slice(0, 6).map((c) => (
                  <Link key={c} href={`/brick/${c}`}><Fig value={c} size={10.5} /></Link>
                ))}
              </div>
            ) : (
              <Micro style={{ color: "var(--color-ink-4)" }}>
                No brick names this instrument. The join failed and nothing was guessed.
              </Micro>
            )}
          </div>
        )}

        {p.brick && <BrickAttachment b={p.brick} kind={p.post.kind} price={p.post.price} deadline={p.post.deadline} />}

        <div style={{ display: "flex", gap: 18, alignItems: "center", paddingTop: 2 }}>
          <Act label="reply" count={p.replies} />
          <button type="button" onClick={() => setLiked((l) => !l)}
            style={{ display: "inline-flex", gap: 7, alignItems: "center" }} aria-pressed={liked}
            aria-label={liked ? "Remove your like" : "Like this"}>
            <Burst on={liked} tint="var(--color-brand)">
              <span style={{
                width: 11, height: 11, borderRadius: 3,
                border: `1.5px solid ${liked ? "var(--color-brand)" : "var(--color-ink-3)"}`,
                background: liked ? "var(--color-brand)" : "transparent", display: "block",
                transition: "background-color 160ms var(--ease-out), border-color 160ms var(--ease-out)",
              }} />
            </Burst>
            <Tally value={p.post.likes.length + (liked && !p.liked ? 1 : 0)} tone={liked ? "var(--color-brand)" : "var(--color-ink-3)"} />
          </button>
          <Act label="quote" />
          {p.brick && <Act label="offer to fill" />}
          <span style={{ marginLeft: "auto" }}><Views start={p.replies * 37 + p.post.likes.length * 11 + 42} /></span>
        </div>
      </div>
    </article>
  );
}

function Act({ label, count }: { label: string; count?: number }) {
  return (
    <button type="button" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <Micro as="span" style={{ color: "var(--color-ink-4)" }}>{label}</Micro>
      {count !== undefined && count > 0 && <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{count}</span>}
    </button>
  );
}

function BrickAttachment({ b, kind, price, deadline }: { b: NonNullable<FeedPost["brick"]>; kind: Post["kind"]; price?: number; deadline?: number }) {
  const u = until(b.deadline);
  return (
    <Link href={`/brick/${b.code}`} style={{ display: "block" }}>
      <div className="row-hover" style={{
        border: "1px solid var(--color-line)", display: "grid", gridTemplateColumns: "3px minmax(0,1fr)",
      }}>
        <span style={{ background: b.verified ? "var(--color-seal)" : "var(--color-ink-4)" }} />
        <div style={{ padding: "9px 11px", display: "grid", gap: 6, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ display: "inline-flex", gap: 8, alignItems: "center", minWidth: 0 }}>
              <Fig value={b.code} size={11} weight={560} />
              <span className="fig" style={{ fontSize: 9.5, fontWeight: 600, padding: "1px 3px", background: "var(--color-sunk)", color: "var(--color-ink-3)" }}>{b.domain}</span>
            </span>
            <StateMark state={b.state} showRule={false} />
          </div>
          <span style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{b.title}</span>
          <div style={{ display: "flex", gap: 14, alignItems: "baseline", flexWrap: "wrap" }}>
            <JoinFlash joined={false}><Money gbp={b.gbp} size={12} /></JoinFlash>
            {!["verified", "settled", "returned"].includes(b.state) && (
              <Micro as="span" style={{ color: "var(--color-ink-3)" }}>
                {u.overdue ? `${Math.abs(u.days)}d over` : `due in ${u.days}d`}
              </Micro>
            )}
            <Micro as="span" style={{ color: "var(--color-ink-4)" }}>
              <span className="fig" style={{ letterSpacing: 0 }}>{b.opens}</span> opens
            </Micro>
          </div>
          {kind === "quote" && (
            <Micro style={{ color: "var(--color-ink-4)" }}>
              The post stores the code, never a copy — this reports the brick's state as it moves.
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
