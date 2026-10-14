"use client";
import * as React from "react";
import Link from "next/link";
import type { PostRef } from "@/lib/types";

/* ─── ROUND 21 · D6 · A NAME IN A SENTENCE THAT IS A REFERENCE ──────────────

   ⛔ **IT IS DRAWN FROM THE ROW AND NOT FROM THE TEXT, WHICH IS THE WHOLE
   ROW.** A renderer that finds `@ines` with a regex and links it to
   `/record/ines` is a renderer that agrees with a database it never asked.
   **This one draws only what `post_refs` says the post names** — so a handle
   that resolved to nobody stays as words on screen exactly as it stays as
   words in the record, and the two can never disagree.

   ⚑ **AND THE NAME SHOWN IS THE CURRENT ONE, NOT THE TYPED ONE.** `ref.typed`
   locates the run of text; `ref.label` is read back through the id at query
   time and is what gets drawn. *Rename a member tomorrow and every post that
   named them reads their new name and still lands on their record. That is the
   rename test, and it is the sentence that makes this a reference.*

   ── THE TREATMENT · refero style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`, 19–86
   *"crisp 1px horizontal rules … small dot markers and thin dividers as
   understated interface details"* — **a named thing inside prose is a RULED
   token, never a coloured pill.** `BRIEF-14`'s rule reaches into a run of text:
   a ground on every mention distinguishes nothing, and this product's brand
   fill means *press this*, which a mention is not.                          */

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function hrefFor(r: PostRef): string {
  return r.kind === "member" ? `/record/${r.label}`
    : r.kind === "job" ? `/brick/${r.label}`
    : `/block/${r.label}`;
}

export function Named({ text, refs }: { text: string; refs?: PostRef[] }) {
  if (!refs?.length || !text) return <>{text}</>;

  /* every occurrence of every stored reference, in reading order, overlaps
     dropped — one post can name a job in two sentences and both are it. */
  type Hit = { at: number; len: number; ref: PostRef };
  const hits: Hit[] = [];
  for (const r of refs) {
    if (!r.typed) continue;
    for (const m of text.matchAll(new RegExp(esc(r.typed), "gi")))
      hits.push({ at: m.index!, len: m[0].length, ref: r });
  }
  hits.sort((a, z) => a.at - z.at);

  const out: React.ReactNode[] = [];
  let cursor = 0;
  hits.forEach((h, i) => {
    if (h.at < cursor) return;                      /* overlapped by an earlier hit */
    if (h.at > cursor) out.push(text.slice(cursor, h.at));
    out.push(
      <Link key={`${i}-${h.at}`} href={hrefFor(h.ref)} className="named"
        title={h.ref.kind === "member" ? "A member of this platform." : h.ref.kind === "job" ? "A job on the record." : "A project on the record."}>
        {h.ref.kind === "member"
          ? <>@{h.ref.label}</>
          : <span className="fig">{h.ref.label}</span>}
      </Link>,
    );
    cursor = h.at + h.len;
  });
  if (cursor < text.length) out.push(text.slice(cursor));
  return <>{out}</>;
}
