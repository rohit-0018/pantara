/* ─── ROUND 21 · D6 · WHAT A POST NAMES, AND WHAT IT ONLY SAYS ──────────────

   ⛔ **THE DEFECT, DRIVEN BEFORE A LINE OF THIS WAS WRITTEN.** `types.ts:459`
   declares `person?: string`. *Of 149 posts, **0** use it. 0 use `venture`.
   **0 posts contain an `@` of any kind.*** The field for naming a person
   exists, is typed, is read by nothing, and has never once been written.
   **He is right that it does not work: it does not exist.**

   ⚑ **AND THE SCHEMA COULD NOT HAVE HELD WHAT HE ASKED FOR ANYWAY** —
   `person?: string` is SINGULAR. `db/migrations/0004_mentions.sql` is the join
   that replaces it; this file is the rule that decides what goes in it.

   ── ONE FILE, TWO CALLERS, AND THAT IS THE POINT ──────────────────────────
   **`/api/post` stores what this returns. The composer SHOWS what this returns,
   before the press.** *Round fifteen: the consequence is the label — a control
   states what it will take before you press it, counted, against what is on
   screen.* **Two readers of one rule cannot disagree about what a post names.**

   ⛔ **IT IMPORTS NOTHING.** The composer is a `"use client"` file and the spine
   is `node:fs`; `scripts/db-check.mjs` fails the build if those two ever meet.
   *The caller brings the sets; this file brings the ruling.*                */

/** ⚑ THE TWO TOKEN SHAPES THIS PRODUCT ALREADY WRITES EVERYWHERE.
 *  `@ines` is how every post, every card and every quote panel in the tree
 *  already prints a member — `PostCard.tsx:109` has rendered it since round
 *  nine. `PR-0346` is a job's code and `BL-0104` is a project's id, and they
 *  share one shape, which is why one pattern finds both and the RESOLUTION
 *  decides which table it is. *Nothing new is invented for a member to learn.* */
export const HANDLE_RE = /@([a-z][a-z0-9-]{1,23})/gi;
export const CODE_RE = /\b([A-Z]{2}-\d{4})\b/g;

export type RefKind = "member" | "job" | "project";

/** what becomes a row in `post_refs` */
export interface Ref { kind: RefKind; key: string; typed: string }
/** what stays as words, and why — which is `D2`'s PROSE class, made visible */
export interface Words { typed: string; why: string }

export interface Known {
  members: readonly string[];
  jobs: readonly string[];
  projects: readonly string[];
  /** ⛔ `Consent.mayTagIntoWork`, per member. **Absent means REFUSED**, because
   *  in this record silence is refusal — `types.ts` defaults it to off. */
  tagIntoWork?: Readonly<Record<string, boolean>>;
}

export interface Plan {
  refs: Ref[];
  words: Words[];
  /** the post names a job or a project — the fact that changes which consent
   *  field is being spent */
  namesWork: boolean;
}

/* ─── ⛔ THE CONSENT RULING, STATED RATHER THAN REACHED FOR ──────────────────

   `Member.consent` holds three fields that could all plausibly govern this and
   they govern three different acts. **The row must not reach for the wrong
   one**, so this is the whole ruling, in one place:

   | the act | the field | this round |
   |---|---|---|
   | naming a person in a sentence | **none** — public speech | ✅ always allowed |
   | naming them BESIDE a piece of work | **`mayTagIntoWork`**, default OFF | ⛔ refused unless open |
   | whether being named lets you write to them | **`contactable`** | ⚑ NOT READ HERE |

   ⚑ **THE THIRD IS THE ONE WORTH WRITING DOWN.** *Being named is not an
   introduction.* A post that names you creates no right to reach you, and this
   round does not quietly hand one over by reading a field it has no business
   reading. **`contactable` appears nowhere in this file, and that is the point.*/
export const CONSENT_SPENT = "mayTagIntoWork";

/** the one rule, read by the writer and by the composer that shows it first. */
export function plan(body: string, known: Known): Plan {
  const refs: Ref[] = [];
  const words: Words[] = [];
  const seen = new Set<string>();

  const members = new Set(known.members);
  const jobs = new Set(known.jobs);
  const projects = new Set(known.projects);

  /* ⛔ THE WORK IS RESOLVED FIRST, BECAUSE THE PEOPLE RULE DEPENDS ON IT. A
     post that names a job is a post that attaches whoever it names TO that job,
     and that is a different act from saying their name. */
  const codes: { key: string; typed: string }[] = [];
  for (const m of body.matchAll(CODE_RE)) codes.push({ key: m[1], typed: m[1] });

  for (const c of codes) {
    if (seen.has(`c:${c.key}`)) continue;
    seen.add(`c:${c.key}`);
    if (jobs.has(c.key)) refs.push({ kind: "job", key: c.key, typed: c.typed });
    else if (projects.has(c.key)) refs.push({ kind: "project", key: c.key, typed: c.typed });
    else words.push({
      typed: c.typed,
      /* ⛔ §G11 · A REFUSAL SAYS WHAT WOULD MAKE IT PASS. */
      why: "no job or project carries that code, so it stayed as words",
    });
  }
  const namesWork = refs.some((r) => r.kind === "job" || r.kind === "project");

  for (const m of body.matchAll(HANDLE_RE)) {
    const key = m[1].toLowerCase();
    if (seen.has(`m:${key}`)) continue;
    seen.add(`m:${key}`);
    if (!members.has(key)) {
      words.push({ typed: m[0], why: "nobody on the platform answers to that handle" });
      continue;
    }
    /* ⛔ THE ONE CONSENT FIELD THIS ROUND SPENDS, AND ONLY WHERE IT APPLIES. */
    if (namesWork && !known.tagIntoWork?.[key]) {
      words.push({
        typed: m[0],
        why: "has not opened being tagged into work — say their name without naming a job and it posts as speech",
      });
      continue;
    }
    refs.push({ kind: "member", key, typed: m[0] });
  }

  return { refs, words, namesWork };
}

/** one sentence for the composer and for the written card, in the product's own
 *  storage grammar — `posts.refs[p-0031→ines]` is a row, and a row is what this
 *  product confirms with. */
export function refRow(kind: RefKind, key: string): string {
  return `post_refs[${kind}=${key}]`;
}
