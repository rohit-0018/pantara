import Link from "next/link";
import { SURFACES, GROUPS, TOTAL_OBJECTIVES } from "@/lib/surfaces";
import { SURFACE_STATUS } from "@/lib/manifest";
import { Shell } from "@/components/Shell";
import { Micro, Fig, H, Panel } from "@/components/prim";
import { BRICKS, MEMBERS, VERIFICATIONS, SETTLEMENTS, STANDING_LOG, VENTURES, SOCIETIES } from "@/lib/seed";
import { POSTS, THREADS, CALLS, ADMIN_TRAIL } from "@/lib/content";
import { edges } from "@/lib/network";
import { compact } from "@/lib/fmt";

export const dynamic = "force-static";

const DOT: Record<string, { fill: string; label: string }> = {
  built:   { fill: "var(--color-seal)", label: "Built" },
  partial: { fill: "var(--color-ink-2)", label: "Partial" },
  absent:  { fill: "transparent", label: "Absent" },
};

function Status({ s }: { s: "built" | "partial" | "absent" }) {
  const d = DOT[s];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
      <span style={{
        width: 7, height: 7, background: d.fill, flex: "0 0 auto",
        border: s === "absent" ? "1px solid var(--color-ink-4)" : undefined,
        ...(s === "partial" ? { background: "var(--color-panel)", boxShadow: "inset 0 0 0 2px var(--color-ink-2)" } : {}),
      }} />
      <Micro as="span" style={{ color: s === "absent" ? "var(--color-ink-4)" : "var(--color-ink-2)" }}>{d.label}</Micro>
    </span>
  );
}

export default function Home() {
  const built = SURFACES.filter((s) => SURFACE_STATUS[s.slug].status === "built");
  const partial = SURFACES.filter((s) => SURFACE_STATUS[s.slug].status === "partial");
  const rows = [
    ["members", MEMBERS.length], ["bricks", BRICKS.length], ["ventures", VENTURES.length],
    ["societies", SOCIETIES.length], ["verifications", VERIFICATIONS.length],
    ["settlement rows", SETTLEMENTS.length], ["standing events", STANDING_LOG.length],
    ["network edges", edges().length], ["posts", POSTS.length],
    ["threads", THREADS.length], ["calls", CALLS.length], ["admin events", ADMIN_TRAIL.length],
  ] as const;

  return (
    <Shell title="Pantara" sub="Seventeen surfaces">
      <div style={{ display: "grid", gap: 28, maxWidth: 1180 }}>
        <div style={{ display: "grid", gap: 14 }}>
          <H level={1} sub="A market for work that somebody other than the person who did it confirmed. This page is the only window into the run, and it does not flatter itself: a surface reads Built when its route renders real rows at real volume, Partial when objectives are outstanding, and Absent when there is no route.">
            Seventeen surfaces, {TOTAL_OBJECTIVES} objectives
          </H>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "baseline" }}>
            <Counter label="Built" value={built.length} of={SURFACES.length} />
            <Counter label="Partial" value={partial.length} of={SURFACES.length} />
            <Counter label="Absent" value={SURFACES.length - built.length - partial.length} of={SURFACES.length} />
          </div>
        </div>

        <section style={{ display: "grid", gap: 0, border: "1px solid var(--color-rule)", background: "var(--color-panel)" }}>
          <div style={{
            display: "grid", gridTemplateColumns: "minmax(0,2.2fr) 86px 48px minmax(0,3fr)",
            gap: 18, padding: "0 12px", height: 30, alignItems: "center",
            background: "var(--color-recess)", borderBottom: "1px solid var(--color-rule)",
          }} className="idx-row">
            <Micro>Surface</Micro><Micro>State</Micro>
            <Micro style={{ textAlign: "right" }}>Obj.</Micro>
            <Micro className="hide-sm">Section</Micro>
          </div>
          {GROUPS.flatMap((g) => {
            const items = SURFACES.filter((s) => s.group === g);
            return [
              <div key={`g-${g}`} style={{ padding: "7px 12px 5px", borderBottom: "1px solid var(--color-rule-2)", background: "var(--color-canvas)" }}>
                <Micro style={{ color: "var(--color-ink-4)" }}>{g}</Micro>
              </div>,
              ...items.map((s) => {
                const st = SURFACE_STATUS[s.slug];
                const live = st.status !== "absent";
                const Row = (
                  <div className="idx-row row-hover" style={{
                    display: "grid", gridTemplateColumns: "minmax(0,2.2fr) 86px 48px minmax(0,3fr)",
                    gap: 18, padding: "0 12px", minHeight: 38, alignItems: "center",
                    borderBottom: "1px solid var(--color-rule-2)",
                  }}>
                    <span style={{ display: "grid", gap: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 13, fontWeight: 520, color: live ? "var(--color-ink)" : "var(--color-ink-3)" }}>{s.name}</span>
                      <span className="hide-lg" style={{ fontSize: 11.5, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.blurb}</span>
                    </span>
                    <Status s={st.status} />
                    <Fig value={s.objectives} size={12} dim className="text-right" />
                    <span className="hide-sm" style={{ fontSize: 11.5, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {st.note || s.section}
                    </span>
                  </div>
                );
                return live
                  ? <Link key={s.slug} href={`/${s.slug}`}>{Row}</Link>
                  : <div key={s.slug}>{Row}</div>;
              }),
            ];
          })}
        </section>

        <section style={{ display: "grid", gap: 10 }}>
          <H level={3} sub="The record every surface reads from. Generated deterministically so the server and the client see the same rows.">What is in the record</H>
          <Panel pad={false}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
              {rows.map(([label, n], i) => (
                <div key={label} style={{
                  padding: "11px 12px", borderRight: "1px solid var(--color-rule-2)",
                  borderBottom: "1px solid var(--color-rule-2)", display: "grid", gap: 3,
                }}>
                  <Fig value={compact(n as number)} size={17} weight={560} />
                  <Micro>{label}</Micro>
                </div>
              ))}
            </div>
          </Panel>
        </section>
      </div>
      <style>{`
        .text-right { text-align: right; display: block; }
        @media (max-width: 820px) { .idx-row { grid-template-columns: minmax(0,1fr) 86px 48px !important; } }
        @media (max-width: 620px) { .hide-lg { display: none; } }
      `}</style>
    </Shell>
  );
}

function Counter({ label, value, of }: { label: string; value: number; of: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 7 }}>
      <Fig value={value} size={24} weight={560} />
      <span className="fig" style={{ fontSize: 12, color: "var(--color-ink-3)" }}>/{of}</span>
      <Micro as="span">{label}</Micro>
    </span>
  );
}
