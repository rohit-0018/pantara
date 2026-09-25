import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { AskBox } from "@/components/AskBox";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, MemberName, Seal, Money } from "@/components/prim";
import { AnalystChat } from "@/components/AnalystChat";
import { SpringNum, Columns, StackBar } from "@/components/draw";
import { ANALYST_OPENING, METERING, CLERK_PRICE } from "@/lib/content";
import { working, evidenceCount } from "@/lib/working";
import { defaultAcceptance, designatedCount, draftAccepted } from "@/lib/accept";
import { creditsOf } from "@/lib/credits";
import { MEMBER_BY_HANDLE, BRICKS } from "@/lib/seed";
import { youAre, viewer } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { REGISTRY } from "@/lib/taxonomy";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { NOW, DAY } from "@/lib/taxonomy";

export const metadata = pageMeta("analyst");

export const dynamic = "force-dynamic";

const CAN = [
  ["Break an objective into priced jobs", "Ordered, with dependencies, at prices drawn from what the same type actually settled for."],
  ["Find people from a description", "Ranked on confirmed work, never on profile text, and it names the jobs that put each one where it is."],
  ["Read the market", "Movements in demand, settled pricing and fill speed, by field and by period."],
  ["Assess a venture or a counterparty", "What is proven, what is open, who is attached — and what the record does not hold."],
  ["Act on your instruction", "Post, filter, claim, tag, split, prepare settlement. Every act writes the rows your own would, plus the instruction that authorised it."],
  ["Write things", "Briefs, specifications, tokenomics, artwork. Marked as writing, never as something the record says."],
];

const WONT = [
  ["Return anything you are not allowed to see", "Permission rows are read before every retrieval, so consent settings, visibility, category access and your autonomy setting all hold. It stays usable around private rooms without disclosing what is in them."],
  ["Judge a counterparty for you", "It will show you what the record says and let you decide."],
  ["Post anything without you", "Nothing it drafts reaches the Market until you authorise it."],
  ["Compute a figure from too few rows", "Under three settlements it says so instead of printing a median."],
];

type SP = Record<string, string | string[] | undefined>;

export default async function AnalystPage({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  const you = await youAre();

  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "";
  /* ⛔ ROUND 24 · H4 · THE ANALYST READS WHAT THIS ACCOUNT CAN SEE, AND THAT IS
     A CHANGE. *It read every job in the record — societies the asker had never
     been admitted to included — under a line saying "everything your account
     can see".* `lib/ask.ts` carries the ruling. */
  const askingAs = (await viewer())?.handle ?? you;
  const hue = SURFACE_HUE.analyst;
  const mine = METERING.filter((m) => m.handle === you);
  const last30 = mine.filter((m) => m.at > NOW - 30 * DAY);
  /* ⛔ §X2 SUPERSEDES BRIEF-3 §I4. That line said the two meters are never
     pooled; this one says they are one pool. Both still write their own rows —
     which half you spent is the point of showing a breakdown — but there is one
     balance and one allowance, and it is the same number the rail shows. */
  const cr = creditsOf(you);
  const spent = cr.spent;
  const clerkSpent = cr.byMeter.find((m) => m.meter === "clerk")?.spent ?? 0;
  const analystSpent = cr.byMeter.find((m) => m.meter === "analyst")?.spent ?? 0;
  const clerkCalls = last30.filter((m) => m.kind === "clerk-call").length;
  const allowance = cr.allowance;
  const gaps = REGISTRY.filter((t) => t.gap);
  const drafts = (ANALYST_OPENING.find((t) => t.drafts)?.drafts) ?? [];
  const accept = defaultAcceptance(you);
  const mineCount = drafts.filter((d) => draftAccepted(d, accept)).length;
  const acceptCount = designatedCount(accept);

  const byKind = ["analyst-question", "search", "decomposition", "delegated-action", "route-request"].map((k, i) => ({
    label: k.split("-")[0], value: last30.filter((m) => m.kind === k).reduce((t, m) => t + m.cost, 0),
    hue: [hue.solid, "var(--color-d-it)", "var(--color-d-tk)", "var(--color-d-gr)", "var(--color-d-rs)"][i],
  }));

  /* ⛔ ROUND 40 · N1 · THE STEPS ARE ANOTHER MEMBER'S CONSULTATION.
     *`working()` is built from `ANALYST_OPENING`'s drafts, so the ask box's own
     "THE WORKING" panel described a question this member never asked.* ⛑ **It
     is passed only once something has been asked**, and `Working` renders
     nothing on an empty list. */
  const askBox = (
    <AskBox allowance={allowance} used={spent} steps={q.trim() ? working() : []} rows={evidenceCount()} examples={[
      "Break this objective into priced jobs",
      "Who has actually delivered audit work?",
      "What does a token opinion cost, and how long does it take?",
      "What is my network missing?",
      "Find me somebody who has settled in three jurisdictions",
    ]} />
  );

  const explains = (
    <>
      <Panel>
        <div style={{ display: "grid", gap: 12 }}>
          <Label>What it can do</Label>
          {CAN.map(([t, d]) => (
            <div key={t} style={{ display: "grid", gap: 3 }}>
              <span style={{ fontSize: 13, fontWeight: 650 }}>{t}</span>
              <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{d}</span>
            </div>
          ))}
        </div>
      </Panel>
      <Panel tone="sunk">
        <div style={{ display: "grid", gap: 12 }}>
          <Label>What it will not do</Label>
          {WONT.map(([t, d]) => (
            <div key={t} style={{ display: "grid", gap: 3 }}>
              <span style={{ fontSize: 13, fontWeight: 650 }}>{t}</span>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{d}</span>
            </div>
          ))}
        </div>
      </Panel>
    </>
  );

  /* ─── ⛔ ROUND 40 · N1 · A MEMBER WHO HAS ASKED NOTHING SEES THE ASK BOX ───

      > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "Genuinely empty — just the ask box".**

      ⛔ **WHAT WAS HERE INSTEAD:** *the Analyst opened on a consultation the
      member had never had — `ANALYST_OPENING`, a fixed transcript with
      questions attributed to them, nine drafts, provenance rows and a control
      to post the result.* **Beside it, a panel counting how many of "the drafts
      below" fell inside their own declaration** — a sentence about somebody
      else's consultation, addressed to them.

      ⛑ **WHAT SURVIVES IS THE BOX AND THE PRODUCT EXPLAINING ITSELF.** *"What
      it can do" and "What it will not do" are the Analyst describing its own
      behaviour — no member's record is read for either* — **which is the
      FlutterFlow reference's "chrome whole, body honest", and the acceptance's
      "the ask box and its own explanation".*

      ⚑ **THE CREDIT POOL IS INSIDE `AskBox` AND IT IS THE READER'S OWN** —
      *the round's one distinction: a figure the platform issues to the READER
      is legitimately theirs. The breakdown chart, the gaps panel and the
      transcript are not, and they are gone until something is asked.*     */
  if (!q.trim()) return (
    <Shell title="Pantara Analyst" hue={hue} wide>
      <div style={{ display: "grid", gap: 20, paddingTop: 6 }} data-asked="nothing">
        {askBox}
        <p style={{ fontSize: 13.5, color: "var(--color-ink-3)", margin: 0, maxWidth: "58ch", lineHeight: 1.55 }}>
          You have not asked it anything yet. What it answers with appears here, and nothing it drafts
          reaches the Market until you authorise it.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, alignItems: "start" }}>
          {explains}
        </div>
      </div>
    </Shell>
  );

  return (
    <Shell title="Pantara Analyst" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>

        <AskBox allowance={allowance} used={spent} steps={working()} rows={evidenceCount()} examples={[
          "Break this objective into priced jobs",
          "Who has actually delivered audit work?",
          "What does a token opinion cost, and how long does it take?",
          "What is my network missing?",
          "Find me somebody who has settled in three jurisdictions",
        ]} />

        {/* §AG2 · THE ANALYST READS YOUR DECLARATION WHILE IT IS STILL DRAFTING.
            Decomposing an objective is also deciding what you are handing to
            other people, and the product knows what you said you would take. */}
        <Panel>
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
              <Label>Measured against what you said you accept</Label>
              <Btn href="/make?t=accept" size="sm">Change it</Btn>
            </div>
            <span style={{ fontSize: 15, lineHeight: 1.55, maxWidth: "78ch" }}>
              <SpringNum value={mineCount} size={13} weight={700} /> of the {drafts.length} drafts below fall inside
              your own declaration — the fields you work in, the sizes you take and the payment shapes you will carry.
              {mineCount > 0
                ? <> You could hold {mineCount === 1 ? "that one" : "those"} yourself instead of posting {mineCount === 1 ? "it" : "them"}.</>
                : <> None of them are work you have said you want, so all of it goes to the market.</>}
              {" "}Across the whole market your declaration catches{" "}
              <SpringNum value={acceptCount} size={13} weight={700} /> open {acceptCount === 1 ? "job" : "jobs"}.
            </span>
          </div>
        </Panel>

        <div id="ask" style={{ scrollMarginTop: 76 }} />
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.6fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="an-grid">
          <div style={{ minWidth: 0 }}>
            <AnalystChat turns={ANALYST_OPENING} drafts={drafts} asked={q} asker={askingAs} scope={{ member: askingAs }} />
          </div>

          <aside style={{ display: "grid", gap: 16, alignContent: "start" }}>
            <Panel>
              <div style={{ display: "grid", gap: 14 }}>
                <Label>One pool, and what has come out of it</Label>
                <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                  <SpringNum value={cr.left} size={32} weight={800} display tone={hue.solid} />
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>credits left of {allowance}</span>
                </div>
                {/* one bar, two spenders — the Clerk and the Analyst draw on the
                    same balance, and the bar is the only place that is visible */}
                <StackBar height={10} total={allowance} parts={[
                  { label: "the Analyst", value: analystSpent, hue: hue.solid },
                  { label: "the Clerk", value: clerkSpent, hue: SURFACE_HUE.clerk.solid },
                  { label: "left", value: cr.left, hue: "var(--color-sunk)" },
                ]} />
                <Columns height={64} items={byKind} showValues />
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  Each question writes a metering row.
                </span>

                {/* §X2 · one balance, and what each side of it took */}
                <div style={{ display: "grid", gap: 9, paddingTop: 12, borderTop: "1px solid var(--color-line-2)" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                    {[
                      { n: analystSpent, l: "the Analyst", t: hue.solid, note: "questions, searches, decompositions" },
                      { n: clerkSpent, l: "the Clerk", t: SURFACE_HUE.clerk.solid, note: `${clerkCalls} ${clerkCalls === 1 ? "call" : "calls"}, ${CLERK_PRICE.perCall} to open and ${CLERK_PRICE.perMinute} a minute` },
                    ].map((x) => (
                      <div key={x.l} style={{ display: "grid", gap: 3 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                          <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2, background: x.t }} />
                          <span style={{ fontSize: 11.5, fontWeight: 650 }}>{x.l}</span>
                        </span>
                        <SpringNum value={x.n} size={20} weight={800} />
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.35 }}>{x.note}</span>
                      </div>
                    ))}
                  </div>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                    One pool. Anything you set to run on its own draws on it too, and every surface that
                    can be automated says what it costs before you turn it on.
                  </span>
                </div>

                <Btn href="/premium" size="sm">See what each plan allows</Btn>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>What it can do</Label>
                {CAN.map(([t, d]) => (
                  <div key={t} style={{ display: "grid", gap: 3 }}>
                    <span style={{ fontSize: 13, fontWeight: 650 }}>{t}</span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{d}</span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel tone="sunk">
              <div style={{ display: "grid", gap: 12 }}>
                <Label>What it will not do</Label>
                {WONT.map(([t, d]) => (
                  <div key={t} style={{ display: "grid", gap: 3 }}>
                    <span style={{ fontSize: 13, fontWeight: 650 }}>{t}</span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{d}</span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel hue={{ room: "var(--color-delivered-room)" }}>
              <div style={{ display: "grid", gap: 10 }}>
                <Label tone="var(--color-delivered-deep)">Gaps it has flagged</Label>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                  Where nothing in the registry fits, it flags a gap.
                </span>
                {gaps.map((g) => (
                  <div key={g.code} style={{ padding: "11px 13px", borderRadius: "var(--r-sm)", background: "var(--color-surface)", display: "grid", gap: 3 }}>
                    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{g.code}</span>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{g.name}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </aside>
        </div>
      </div>
      <style>{`@media (max-width: 1040px) { .an-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}
