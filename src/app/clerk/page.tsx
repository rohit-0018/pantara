import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, MemberName, DomainMark } from "@/components/prim";
import { ClerkDoc } from "@/components/ClerkDoc";
import { SpringNum, StackBar } from "@/components/draw";
import { CONTRACTS, FORMS, INTAKE_QUESTIONS } from "@/lib/content";
import { BRICK_BY_CODE, ME, MEMBER_BY_HANDLE } from "@/lib/seed";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { date, dateLong, totalGbp } from "@/lib/fmt";
import { NOW } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

export default function Clerk() {
  const hue = SURFACE_HUE.clerk;
  const c = CONTRACTS[0];
  const form = FORMS.find((f) => f.id === c.form)!;
  const brick = BRICK_BY_CODE[c.brick];
  const expired = FORMS.filter((f) => f.reviewExpiry < NOW);
  const usable = FORMS.filter((f) => f.reviewExpiry >= NOW);

  return (
    <Shell title="The Clerk" sub="Nobody types the terms in" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 14, maxWidth: 600 }}>
              <h1 className="display" style={{ fontSize: "clamp(30px, 4.6vw, 56px)" }}>The contract writes itself from what you already agreed</h1>
              <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                The work, what counts as finished, and the payment — which need not be cash — are already on the job.
                The document is filled from those rows, so a later disagreement has something to point at, and every
                term is a line the platform can test.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 26 }}>
              <Fig v={usable.length} l="forms a solicitor signed" hue={hue.solid} />
              <Fig v={form.clauses.length} l="clauses in this one" hue={hue.solid} />
              <Fig v={c.version} l="versions of this document" hue="var(--color-brand)" />
            </div>
          </div>
        </Room>

        <Panel hue={STATE_HUE.delivered}>
          <div style={{ display: "grid", gap: 10 }}>
            <Label tone="var(--color-delivered)">Read this before you sign anything</Label>
            <span style={{ fontSize: 15, lineHeight: 1.6, maxWidth: "80ch" }}>
              You must read the contract before signing it. It is machine generated. No solicitor has read your deal.
              Pantara is not a law firm. If something in it is wrong, report it through Trust &amp; Safety and it will be
              looked at by a person.
            </span>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <Btn size="sm" href="/trust">Report a fault in a form</Btn>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>
                This wording appears in the room, on page one, in the metadata and above the sign button. It is not dismissible.
              </span>
            </div>
          </div>
        </Panel>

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
          otherParty={MEMBER_BY_HANDLE[brick.holder === ME ? brick.issuer : brick.holder ?? brick.issuer]?.name ?? ""}
        />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <Label>The form library</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                Whole documents, not loose clauses. Each is signed by a named solicitor with a firm, a date, a
                jurisdiction, a scope and a review expiry.
              </span>
              <div style={{ display: "grid", gap: 10 }}>
                {FORMS.map((f) => {
                  const dead = f.reviewExpiry < NOW;
                  return (
                    <div key={f.id} style={{ display: "grid", gap: 6, padding: 15, borderRadius: "var(--r-sm)", background: dead ? "var(--color-sunk)" : "var(--color-sunk)", opacity: dead ? 0.72 : 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                        <span style={{ fontSize: 13.5, fontWeight: 650 }}>{f.name}</span>
                        <Chip hue={dead ? STATE_HUE.disputed : STATE_HUE.verified}>{dead ? "past review" : "in review date"}</Chip>
                      </div>
                      <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
                        {f.solicitor}, {f.firm} · {f.jurisdiction} · expires {dateLong(f.reviewExpiry)}
                      </span>
                      {dead && (
                        <span style={{ fontSize: 12.5, color: STATE_HUE.disputed.deep, fontWeight: 600 }}>
                          Unreachable by assembly. A form past its review date cannot be used, no matter who asks.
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
                  <span style={{ fontSize: 13.5, fontWeight: 650 }}>The fast path</span>
                  <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                    The terms are pre-answered when the job is posted. Accepting the job accepts them.
                  </span>
                </div>
                <div style={{ padding: 15, borderRadius: "var(--r-sm)", background: hue.room, color: hue.deep, display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 650 }}>The agreed path · this one</span>
                  <span style={{ fontSize: 12.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                    A room opens and the two of you settle the terms line by line. A signature on one version does not
                    bind the next.
                  </span>
                </div>
              </div>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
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
              <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                A contract is a record of what two people agreed. It is not evidence that either of them is any good,
                and it writes nothing that a match, a door or a board reads.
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
        <span style={{ width: 8, height: 8, borderRadius: 99, background: hue }} />{k}
      </span>
      <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", paddingLeft: 16 }}>{v}</span>
    </div>
  );
}

function Fig({ v, l, hue }: { v: number; l: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--room-ink-2)", maxWidth: "14ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
