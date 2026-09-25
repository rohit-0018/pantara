import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, MemberName, DomainMark } from "@/components/prim";
import { ClerkDoc } from "@/components/ClerkDoc";
import { SpringNum, StackBar } from "@/components/draw";
import { CALL_NOTES, CONTRACTS, FORMS, INTAKE_QUESTIONS } from "@/lib/content";
import { HouseGate } from "@/components/HouseGate";
import { isOperator } from "@/lib/house";
import { BRICK_BY_CODE, MEMBER_BY_HANDLE } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { date, dateLong, totalGbp } from "@/lib/fmt";
import { NOW } from "@/lib/taxonomy";
import { ClerkDraft } from "@/components/ClerkDraft";

export const metadata = pageMeta("clerk");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

export default async function Clerk({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const hue = SURFACE_HUE.clerk;
  /* ─── ROUND 21 · D6 · THE DOOR NAMED A CONTRACT AND LANDED ON ANOTHER ─────
     ⛔ **`/brick/[code]` HAS LINKED HERE AS `?c=<id>` SINCE ROUND NINE AND THIS
     PAGE NEVER READ THE PARAMETER.** *It opened `CONTRACTS[0]` whatever the
     link said.* **A door that names one document and opens a different one is
     worse than no door** — and it was found by walking the route `§⑦` asks for
     rather than by reading this file.
     ⚑ `?b=<job code>` is the same door from a job that has no contract yet, and
     it is answered rather than ignored. */
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;
  const askedC = one("c");
  const askedB = one("b");
  const wanted = (askedC && CONTRACTS.find((x) => x.id === askedC))
    || (askedB && CONTRACTS.find((x) => x.brick === askedB)) || null;
  const askedFor = askedC ?? askedB ?? null;
  /* what was asked for and does not exist — stated, never silently swapped */
  const notDrafted = askedFor && !wanted ? askedFor : null;
  const carry = askedFor ? `&${askedC ? "c" : "b"}=${askedFor}` : "";
  const c = wanted || CONTRACTS[0];
  const form = FORMS.find((f) => f.id === c.form)!;
  const brick = BRICK_BY_CODE[c.brick];
  /* ⛔ ROUND 26 · K3 · WHICH SIDE OF THE CONTRACT THE READER IS ON. *"The other
     party" was computed against the protagonist, so a member reading their own
     contract was shown their own name as the counterparty.* */
  await hydrate();
  const you = await youAre();
  const expired = FORMS.filter((f) => f.reviewExpiry < NOW);
  const usable = FORMS.filter((f) => f.reviewExpiry >= NOW);

  /* §AA4 · sold as Operator in two places and gated in none. */
  const preview = (Array.isArray(sp.preview) ? sp.preview[0] : sp.preview) === "1";
  /* the pair that demonstrates the Clerk, both sides off the record */
  const demoNote = CALL_NOTES.find((n) => /depth/i.test(n.body))?.body
    ?? CALL_NOTES[0]?.body;
  const demoClause = CONTRACTS[0]?.schedule?.find((x) => /depth/i.test(x))
    ?? CONTRACTS[0]?.schedule?.[0];

  if (!isOperator(you) && !preview) {
    /* ⛔ 9V V-F3 · WHAT IS BEHIND IT. The gate promised, in its own words,
       that "nothing about what it does is a secret, and you can read all of it
       before you decide" — and kept that promise with a paragraph and three
       buttons over four hundred pixels of empty ground. Counts, from the
       record, never content. */
    return <HouseGate name="The Clerk" hue={hue} tier="operator"
      /* ⛔ ROUND 14 · S3 · the second half of this sentence is the demo
         underneath it, which is captioned SAID ON THE CALL and WRITTEN INTO
         THE CONTRACT and shows the one becoming the other. BRIEF-13 put the
         worked example here precisely so the sentence would not have to
         describe it, and then left the description in. */
      /* ⚑ AND THE PREVIEW CARRIES WHAT WAS ASKED FOR. A gate that drops the
         subject sends a reader who followed one job to a different one. */
      what="put a clerk on your calls" preview={`/clerk?preview=1${carry}`}
      /* ─── ⛔ ROUND 40 · N3 · NO FIGURES ON THE DOOR THAT ASKS FOR MONEY ───

         > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "No invented figures on a screen that asks for money."**
         > *He was offered "allowed if labelled as illustrative" and rejected it.*

         ⛔ **THIS READ "1 contract drafted · 3 standing forms · 6 intake
         questions" AND ALL THREE WERE `.length` ON A CONTENT ARRAY** —
         `CONTRACTS`, `FORMS`, `INTAKE_QUESTIONS`. *`BRIEF-40` names it as the
         trap: a test written against "members with no sign-in row" passes those
         green, because no member row is involved at all, and leaves the exact
         string he killed on screen.*

         ⛑ **WHAT REPLACES THEM IS NOT A NUMBER**, which is the row's own END:
         *where such a figure is removed, what replaces it either comes from the
         member's own record or is not a number at all.* **The door says what is
         behind it in words** — round 13's own note says the labels used to carry
         the argument before the counts did, so this is that argument returning
         rather than a new one invented. ⚑ *`HouseGate` renders nothing when
         `behind` is absent, so the strip disappears instead of reading zero.*

         ⛒ **AND THE WORKED EXAMPLE GOES WITH THEM.** *It drew a real
         `CALL_NOTES` row and a real clause off the contract that call produced —
         another member's call, on the screen that asks for the money, with a
         re-priced figure in it.* **Beta moves REAL money by his standing ruling,
         which is what makes this different from copy.**                      */
      /* ⛔ ROUND 13 · AND ONE WORKED EXAMPLE, BOTH HALVES READ FROM THE RECORD.
         The said line is a real `CALL_NOTES` row and the clause is a real
         `schedule` line off the contract that call produced — they concern the
         same fact, depth 128, because that is what actually happened. Nothing
         here is written for the door. `components/ClerkDraft.tsx`. */
      /* ⛑ BONES RATHER THAN A WORKED EXAMPLE — `HouseGate`'s own prop, round 14:
         show the SHAPE of what is withheld, never a borrowed instance of it. */
      withheld={{ shape: "rows", note: "A contract drafted from what was said on the call rather than retyped from it — the standing forms it fills, the questions it asks first, and every change as current-versus-proposed rather than rewritten in place." }}
    />;
  }

  return (
    <Shell title="The Clerk" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>

        <Doorway
          eyebrow="The Clerk"
          icon="clerk"
          hue={hue}
          job="The contract writes itself"
          fact="The work, the criteria and the payment are already on the job. The document fills from those rows."
          /* ⛔ §J1 · READING THE DOCUMENT IS THE ACT. Signing is the second
             thing and the product refuses to make it the first. */
          actions={<Btn href="#document" tone="brand">Look at it first</Btn>}
          state={[
            /* §AA4 · this counted forms still inside their review date and called them
               "forms a solicitor signed", beside a library listing three, each with a
               named solicitor. Both are true; only one was labelled. */
            { figure: String(usable.length), label: `of ${FORMS.length} still inside their review date` },
            { figure: String(form.clauses.length), label: "clauses in this one" },
            { figure: String(c.version), label: "versions of this document" },
          ]}
          ways={[
            { href: "#document", name: "The form in use", icon: "clerk", figure: String(usable.length), label: "signed off by a solicitor" },
            { href: "#document", name: "Read the document", icon: "box", figure: String(form.clauses.length), label: "clauses in it" },
            { href: "#history", name: "What changed, and who signed", icon: "history", figure: String(c.version), label: "versions of this document" },
          ]}
        />

        {/* ⛔ ROUND 21 · D6 · WHAT WAS ASKED FOR, WHEN IT IS NOT THIS. A reader
            arrives here from one job; this page holds one document. Saying so
            beats showing them somebody else's contract and letting them work it
            out from the job code in the header. §G11: a refusal says what would
            make it pass. */}
        {notDrafted && (
          <Refusal label={`No contract for ${notDrafted} yet`}>
            You followed <b style={{ fontWeight: 650 }}>{notDrafted}</b> to the Clerk and there is no document for it.
            A contract is drafted when a job is taken, from the rows already on it — the work, the criteria and the
            payment. Below is the document the Clerk has written, for a different job, so you can see what yours
            will be.
          </Refusal>
        )}
        {wanted && (
          <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
            This is the document for <Link href={`/brick/${c.brick}`}><b className="fig" style={{ fontWeight: 700 }}>{c.brick}</b></Link>,
            which is the job you followed here.
          </span>
        )}

        <Panel hue={STATE_HUE.delivered}>
          <div style={{ display: "grid", gap: 10 }}>
            <Label tone="var(--color-delivered-deep)">Read this before you sign anything</Label>
            <span style={{ fontSize: 15, lineHeight: 1.6, maxWidth: "80ch" }}>
              You must read the contract before signing it. It is machine generated. No solicitor has read your deal.
              Pantara is not a law firm. If something in it is wrong, report it through Trust &amp; Safety and it will be
              looked at by a person.
            </span>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <Btn size="sm" href="/trust">Report a fault in a form</Btn>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                In the room, on page one, in the metadata, above the sign button. Not dismissible.
              </span>
            </div>
          </div>
        </Panel>

        <div id="document" style={{ scrollMarginTop: 76 }} />
        <ClerkDoc
          contract={{
            id: c.id, version: c.version, path: c.path, hash: c.hash, retentionDays: c.retentionDays,
            slots: c.slots, schedule: c.schedule,
            checks: c.checks, changes: c.changes,
            signatures: c.signatures.map((s) => ({ handle: s.handle, name: MEMBER_BY_HANDLE[s.handle]?.name ?? s.handle, at: dateLong(s.at), versionHash: s.versionHash, ip: s.ip })),
          }}
          form={{ id: form.id, name: form.name, solicitor: form.solicitor, firm: form.firm, jurisdiction: form.jurisdiction, scope: form.scope, expiry: dateLong(form.reviewExpiry), clauses: form.clauses }}
          brick={{ code: brick.code, title: brick.title, domain: brick.domain, total: totalGbp(brick.consideration),
            criteria: brick.criteria.map((x) => x.text), issuer: MEMBER_BY_HANDLE[brick.issuer]?.name ?? brick.issuer,
            holder: brick.holder ? MEMBER_BY_HANDLE[brick.holder]?.name ?? brick.holder : "—" }}
          intake={INTAKE_QUESTIONS}
          otherParty={MEMBER_BY_HANDLE[brick.holder === you ? brick.issuer : brick.holder ?? brick.issuer]?.name ?? ""}
        />

        <div id="history" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, scrollMarginTop: 76 }}>
          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>The form library</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                Whole documents, each signed by a named solicitor, with a review expiry.
              </span>
              <div style={{ display: "grid", gap: 10 }}>
                {FORMS.map((f) => {
                  const dead = f.reviewExpiry < NOW;
                  return (
                    <div key={f.id} style={{ display: "grid", gap: 6, padding: 15, borderRadius: "var(--r-sm)", background: dead ? "var(--color-sunk)" : "var(--color-sunk)", opacity: dead ? 0.72 : 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        <span style={{ fontSize: 13, fontWeight: 650 }}>{f.name}</span>
                        <Chip hue={dead ? STATE_HUE.disputed : STATE_HUE.verified}>{dead ? "past review" : "in review date"}</Chip>
                      </div>
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                        {f.solicitor}, {f.firm} · {f.jurisdiction} · expires {dateLong(f.reviewExpiry)}
                      </span>
                      {dead && (
                        <span style={{ fontSize: 13, color: STATE_HUE.disputed.deep, fontWeight: 600 }}>
                          A form past its review date cannot be used.
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </Panel>

          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>The two paths, and neither is the default</Label>
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ padding: 15, borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 650 }}>The fast path</span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                    The terms are pre-answered when the job is posted. Accepting the job accepts them.
                  </span>
                </div>
                <div style={{ padding: 15, borderRadius: "var(--r-sm)", background: hue.room, color: hue.deep, display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 650 }}>The agreed path · this one</span>
                  <span style={{ fontSize: 13, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                    You settle the terms line by line. A signature binds one version only.
                  </span>
                </div>
              </div>
              <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                Chosen when the job is issued. The Clerk is picked per job and is never required before work begins.
              </span>
            </div>
          </Panel>

          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>What the record keeps</Label>
              <div style={{ display: "grid", gap: 10 }}>
                <KV k="The document, its hash and the signatures" v="Kept permanently" hue="var(--color-verified)" />
                <KV k="The negotiation thread" v={`Kept ${c.retentionDays} days, then deletable by either member`} hue="var(--color-delivered)" />
                <KV k="Standing, evidence grade, any gate" v="Touched by none of this" hue="var(--color-ink-3)" />
              </div>
              <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                A contract writes nothing a match, a door or a board reads.
              </span>
            </div>
          </Panel>
        </div>
      </div>
    </Shell>
  );
}

function KV({ k, v, hue }: { k: string; v: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 600 }}>
        <span style={{ width: 3, height: 12, borderRadius: 2, background: hue }} />{k}
      </span>
      <span style={{ fontSize: 13, color: "var(--color-ink-3)", paddingLeft: 16 }}>{v}</span>
    </div>
  );
}

function Fig({ v, l, hue }: { v: number; l: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)", maxWidth: "14ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
