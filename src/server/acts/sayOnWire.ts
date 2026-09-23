"use server";
/* ─── ROUND 23 · G1 · “I say this on the Wire.” ─────────────────────────────

   ⛔ **MOVED HERE FROM `/api/post`, BEHAVIOUR UNCHANGED.** *Round 21's `D5`
   built the write and `D6` gave it the names a post carries; both were a route
   because there was no seam.* **The route is a caller now.**

   ⚑ **IT IS A TRANSACTION WITH A NAME OF ITS OWN, WHICH RULE 1 ALLOWS** — the
   post and what it names are one act: *a post that saved and references that
   did not is a post whose links silently do not work.*

   ⛔ **AND THE FOUR ACTS THAT CHANGE SOMEBODY ELSE'S WORK ARE STILL REFUSED BY
   NAME.** `cut`, `quote`, `offer` and `verify` need the permission model this
   round builds — `G2` — and until they have it a refusal that names the round
   beats a write path that silently drops an act.                           */
import { sql, tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { CODE_RE, HANDLE_RE, plan, type Known } from "@/lib/mentions";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { did, refused, type Did, mustBeVerified } from "./_shape";

const SPEAKS = new Set(["say", "ask"]);

export async function sayOnWire(input: {
  act: string; body: string; deferred?: string; audience?: string; parent?: string;
}): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to write it under.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const act = String(input.act ?? "");
  const body = String(input.body ?? "").trim();
  if (!body) return refused("There is nothing in the box to write.");
  /* ⛔ THE REFUSAL NAMES THE ROW THAT OWNS THE ACT, NOT THE ROUND. `G2` built
     the permission model; the acts themselves are still being written, and a
     member reading "round 23 owns it" after round 23 has landed is reading a
     sentence that has quietly stopped being true. */
  if (!SPEAKS.has(act))
    return refused(act === "verify"
      ? "A tick is half of what closes a job and releases money. It is written from the job itself, by the issuer or the holder — G3 builds it."
      : `“${act}” changes somebody else's work. Cutting, quoting and offering are written from the job they act on — G5 builds them.`,
      "not-yours");

  const tail = input.deferred ? String(input.deferred).trim() : "";
  const written = [body, tail].filter(Boolean).join("\n\n");

  const wantHandles = [...new Set([...written.matchAll(HANDLE_RE)].map((m) => m[1].toLowerCase()))];
  const wantCodes = [...new Set([...written.matchAll(CODE_RE)].map((m) => m[1]))];
  const [mRows, jRows, pRows] = await Promise.all([
    wantHandles.length ? sql<{ label: string; id: string }>(`select label, id::text as id from members where label = any($1)`, [wantHandles]) : Promise.resolve([]),
    wantCodes.length ? sql<{ label: string; id: string }>(`select label, id::text as id from jobs where label = any($1)`, [wantCodes]) : Promise.resolve([]),
    wantCodes.length ? sql<{ label: string; id: string }>(`select label, id::text as id from projects where label = any($1)`, [wantCodes]) : Promise.resolve([]),
  ]);
  const idOf: Record<string, string> = {};
  for (const r of mRows) idOf[`member:${r.label}`] = r.id;
  for (const r of jRows) idOf[`job:${r.label}`] = r.id;
  for (const r of pRows) idOf[`project:${r.label}`] = r.id;
  const known: Known = {
    members: mRows.map((r) => r.label), jobs: jRows.map((r) => r.label), projects: pRows.map((r) => r.label),
    tagIntoWork: Object.fromEntries(mRows.map((r) => [r.label, !!MEMBER_BY_HANDLE[r.label]?.consent.mayTagIntoWork])),
  };
  const named = plan(written, known);

  const at = Date.now();
  const id = uuidv7(at);
  const label = `p-live-${id.slice(0, 8)}${id.slice(9, 13)}${id.slice(-4)}`;

  const parentLabel = input.parent ? String(input.parent) : "";
  const parent = parentLabel
    ? (await sql<{ id: string }>(`select id::text as id from posts where label = $1`, [parentLabel]))[0]
    : null;
  if (parentLabel && !parent) return refused("The post you are answering is not in the record.", "not-here");

  try {
    const soc = input.audience && input.audience !== "everyone"
      ? (await sql<{ id: string }>(`select id::text as id from societies where label = $1`, [String(input.audience)]))[0]
      : null;
    await tx(async (q) => {
      await q(
        `insert into posts (id, label, author, kind, body, deferred, society, parent, at, house)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,false)`,
        [id, label, who.id, act, body, tail || null, soc?.id ?? null, parent?.id ?? null, at]);
      for (const r of named.refs) {
        const target = idOf[`${r.kind}:${r.key}`];
        if (!target) continue;
        await q(
          `insert into post_refs (post_id, kind, member_id, job_id, project_id, as_typed)
           values ($1,$2,$3,$4,$5,$6)`,
          [id, r.kind,
           r.kind === "member" ? target : null,
           r.kind === "job" ? target : null,
           r.kind === "project" ? target : null,
           r.typed]);
      }
    });
  } catch (e) {
    console.error("[pantara] sayOnWire refused:", e);
    return refused("The record refused it — nothing was written.");
  }

  return did(
    named.refs.length ? `Written, naming ${named.refs.length}.` : "Written.",
    `posts[${label}]`,
    { id: label, at, author: who.handle, refs: named.refs, words: named.words },
    "/wire",
  );
}
