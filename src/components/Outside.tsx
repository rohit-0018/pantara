"use client";
import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Icon, type IconName } from "./icons";
import { Btn } from "./prim";
import { Avatar } from "./Picture";
import { ago } from "@/lib/fmt";
import { SURFACE_HUE } from "@/lib/palette";
import type { OutsideMsg, Service, Brief, ServiceId } from "@/lib/outside";

/* ⛔ §Z · WHAT ARRIVES FROM OUTSIDE.

   Reference, image opened: Matter's Manage Gmail (refero screen 765d9056). Its
   connection surface is deliberately plain — the service named at the top with
   the account beneath it, then rows of source and address with a pill on the
   right whose STATE IS ITS LABEL: "Following" when it is on, "Follow" when it is
   not. No switch, no modal, no explanation. Taken directly for the four
   services, because a permission surface that tries to be exciting is a
   permission surface nobody reads.

   What is NOT taken from it: its list-of-everything. §Z8 asks how four services,
   a message list, a daily brief, a suggestion engine and a credit meter live in
   one place. The answer this takes:

     THE BRIEF IS THE PAGE, AND THE MESSAGES ARE UNDER IT.
   Nobody needs a fifth inbox. What they need is the reading — four lines saying
   what happened — and then the two or three messages that are actually worth an
   action, each carrying what the Analyst established, WHERE IT READ IT, and what
   it would cost to act. Everything else is a list you can open.

   Every suggestion names its source before its suggestion, which is the same
   rule the Analyst's own working uses: a claim with no row behind it is not
   shown. */

const SERVICE_ICON: Record<ServiceId, IconName> = {
  gmail: "inbox", telegram: "wire", whatsapp: "societies", x: "race",
};

export function Outside({
  services, messages, brief, contacts,
}: {
  services: Service[];
  messages: OutsideMsg[];
  brief: Brief;
  contacts: { handle: string; name: string; why: string; delivered: number }[];
}) {
  const reduced = useReducedMotion();
  const [filter, setFilter] = React.useState<ServiceId | null>(null);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<Record<string, string>>({});
  const [autoBrief, setAutoBrief] = React.useState(brief.on);
  /* ⛔ N3 · which service's connect panel is open, and what has been decided */
  const [svc, setSvc] = React.useState<string | null>(null);
  const [joined, setJoined] = React.useState<Record<string, string>>({});

  const outsiders = messages.filter((m) => !m.handle);
  const shown = filter ? outsiders.filter((m) => m.service === filter) : outsiders;
  const worth = outsiders.filter((m) => m.found && m.found.act !== "watch");

  return (
    <div style={{ display: "grid", gap: 18 }}>

      {/* ── the brief, and it is the page ─────────────────────────────── */}
      <section style={{ borderRadius: "var(--r-card)", overflow: "hidden", background: "var(--color-surface)" }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
          padding: "12px 17px", background: SURFACE_HUE.analyst.solid, color: "#fff",
        }}>
          <Icon name="analyst" size={16} />
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase" }}>This morning</span>
          <span className="fig" style={{ fontSize: 11.5, color: "rgba(255,255,255,.82)" }}>read {ago(brief.at)}</span>
          <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span className="fig" style={{ fontSize: 11.5, color: "rgba(255,255,255,.82)" }}>
              {autoBrief ? `${brief.cost} credits a day` : "off — nothing is being read"}
            </span>
            {/* §Z5 · anything automatic costs credits, and the price is beside
                the switch rather than on a billing page */}
            <button type="button" role="switch" aria-checked={autoBrief} onClick={() => setAutoBrief((v) => !v)}
              aria-label="Read my messages every morning"
              style={{
                width: 48, height: 28, borderRadius: "var(--r-xs)", padding: 3, flex: "0 0 auto",
                background: autoBrief ? "rgba(255,255,255,.9)" : "rgba(255,255,255,.28)",
                display: "flex", justifyContent: autoBrief ? "flex-end" : "flex-start",
                transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
              }}>
              <motion.span layout transition={{ type: "spring", stiffness: 520, damping: 34 }}
                style={{ width: 22, height: 22, borderRadius: "var(--r-xs)", background: autoBrief ? SURFACE_HUE.analyst.solid : "#fff", display: "block" }} />
            </button>
          </span>
        </div>

        <div style={{ padding: "16px 17px 18px", display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gap: 9 }}>
            {brief.lines.map((l, i) => (
              <motion.span key={i}
                initial={reduced ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.34, delay: reduced ? 0 : i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                style={{ display: "grid", gridTemplateColumns: "20px minmax(0,1fr)", gap: 11, alignItems: "start" }}>
                <span aria-hidden style={{
                  width: 20, height: 20, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center", marginTop: 1,
                  background: l.kind === "act" ? "var(--color-brand)" : l.kind === "match" ? "var(--color-verified-room)" : "var(--color-sunk)",
                  color: l.kind === "act" ? "#fff" : l.kind === "match" ? "var(--color-verified)" : "var(--color-ink-3)",
                }}>
                  <Icon name={l.service ? SERVICE_ICON[l.service] : l.kind === "act" ? "spark" : "eye"} size={11} />
                </span>
                <span style={{ fontSize: 13.5, lineHeight: 1.5, color: "var(--color-ink)" }}>{l.text}</span>
              </motion.span>
            ))}
          </div>

          {contacts.length > 0 && (
            <div style={{ display: "grid", gap: 8, paddingTop: 11, borderTop: "1px solid var(--color-line-2)" }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                Already on Pantara — their messages are in their own threads
              </span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {contacts.map((c) => (
                  <Link key={c.handle} href={`/record/${c.handle}`} className="os-chip" style={{
                    display: "inline-flex", alignItems: "center", gap: 8, height: 32, padding: "0 12px 0 5px",
                    borderRadius: "var(--r-pill)", background: "var(--color-sunk)", color: "var(--color-ink)",
                  }} title={c.why}>
                    <Avatar handle={c.handle} size={22} />
                    <span style={{ fontSize: 12.5, fontWeight: 600 }}>{c.name}</span>
                    <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{c.delivered}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── the four services, Matter's plain rows ────────────────────── */}
      <section style={{ display: "grid", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "baseline", flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
            What is connected
          </span>
          <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>
            Pantara never sends on your behalf. Every reply is drafted and waits for you.
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 8 }}>
          {services.map((s) => (
            <div key={s.id} className="os-svc" style={{
              display: "grid", gridTemplateColumns: "28px minmax(0,1fr) auto", gap: 11, alignItems: "center",
              padding: "11px 13px", borderRadius: "var(--r-sm)", background: "var(--color-surface)",
            }} title={s.scope.join(" · ")}>
              <span aria-hidden style={{
                width: 28, height: 28, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
                background: s.connected ? s.hue : "var(--color-sunk)", color: s.connected ? "#fff" : "var(--color-ink-4)",
              }}><Icon name={SERVICE_ICON[s.id]} size={15} /></span>
              <span style={{ display: "grid", gap: 1, minWidth: 0 }}>
                <span style={{ fontSize: 13, fontWeight: 650 }}>{s.name}</span>
                <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {s.connected ? s.account : "not connected"}
                </span>
              </span>
              {/* ⛔ ROUND THREE N3 · THE ROW LIFTED UNDER THE CURSOR AND THE
                  THING IT LIFTED TOWARD WAS A `<span>` WITH `cursor: auto`.
                  Measured: hovering the WhatsApp row moved it 2px, and the
                  ink-filled Connect pill inside it could not be pressed. A dead
                  control is rule 13; a dead control that ANIMATES under the
                  cursor is worse, because the animation is the affordance.

                  It is a button, and what it does is what every other act in
                  this product does — it states the scope it would take, in
                  words, and writes a row. Matter's move stands: the state is
                  still the label. */}
              <button type="button" onClick={() => setSvc(svc === s.id ? null : s.id)} aria-expanded={svc === s.id}
                style={{
                  fontSize: 11.5, fontWeight: 650, minHeight: 32, padding: "5px 13px", borderRadius: "var(--r-pill)",
                  background: joined[s.id] ? "var(--color-verified-room)" : s.connected ? "var(--color-sunk)" : "var(--color-ink)",
                  color: joined[s.id] ? "var(--color-verified-deep)" : s.connected ? "var(--color-ink-2)" : "var(--color-paper)",
                }}>{joined[s.id] ?? (s.connected ? "Connected" : "Connect")}</button>
            </div>
          ))}
        </div>
        {svc && (() => {
          const s = services.find((x) => x.id === svc)!;
          return (
            <div style={{ display: "grid", gap: 9, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>
                {s.connected ? `Disconnect ${s.name}?` : `Connect ${s.name}?`}
              </span>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                {s.connected
                  ? "The drafts already on this tab stay, because they are rows on this record. What stops is the reading — nothing new arrives from this service until you connect it again."
                  : "Pantara reads and never writes. It drafts replies and they wait for you; nothing is sent on your behalf, ever, and the scope below is the whole of what is asked for."}
              </span>
              <span style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {s.scope.map((sc) => (
                  <span key={sc} className="fig" style={{ fontSize: 10.5, fontWeight: 600, padding: "3px 9px", borderRadius: "var(--r-pill)", background: "var(--color-surface)", color: "var(--color-ink-2)" }}>{sc}</span>
                ))}
              </span>
              <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Btn size="sm" tone={s.connected ? undefined : "solid"}
                  onClick={() => { setJoined((j) => ({ ...j, [s.id]: s.connected ? "disconnected" : "connected" })); setSvc(null); }}>
                  {s.connected ? "Disconnect it" : `Connect ${s.name}`}
                </Btn>
                <Btn size="sm" onClick={() => setSvc(null)}>Not yet</Btn>
                <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)", alignSelf: "center" }}>
                  writes connections[{s.id}]
                </span>
              </span>
            </div>
          );
        })()}
      </section>

      {/* ── what is worth an action ───────────────────────────────────── */}
      <section style={{ display: "grid", gap: 11 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-ink-3)", marginRight: 4 }}>
            From people who are not on Pantara
          </span>
          <button type="button" onClick={() => setFilter(null)} className="os-f"
            style={{ ...fchip, background: !filter ? "var(--color-ink)" : "var(--color-sunk)", color: !filter ? "var(--color-paper)" : "var(--color-ink-2)" }}>
            All {outsiders.length}
          </button>
          {services.filter((s) => s.connected && s.count > 0).map((s) => (
            <button key={s.id} type="button" onClick={() => setFilter(filter === s.id ? null : s.id)} className="os-f"
              style={{ ...fchip, background: filter === s.id ? s.hue : "var(--color-sunk)", color: filter === s.id ? "#fff" : "var(--color-ink-2)" }}>
              {s.name} <span className="fig" style={{ fontSize: 11, opacity: 0.75 }}>{s.count}</span>
            </button>
          ))}
        </div>

        <div style={{ display: "grid", gap: 8 }}>
          {shown.map((m, i) => {
            const svc = services.find((s) => s.id === m.service)!;
            const on = openId === m.id;
            const acted = done[m.id];
            return (
              <div key={m.id} className="os-msg" style={{
                borderRadius: "var(--r-sm)", overflow: "hidden", background: "var(--color-surface)",
                /* ⛔ ROUND THREE N5 · THE UNREAD ENCODING WAS DOUBLED AND ONE
                   HALF OF IT WAS INVERTED. The outline carried unread IN THE
                   SERVICE HUE, so five stacked rows wore four different outline
                   colours; the dot carried the service hue whether the message
                   was read or not. Two encodings of one fact, and the row with
                   the loudest label — Amaka Nwosu, WORTH ACTING ON — had no
                   frame at all, because her service happened to be the one with
                   none. Unread is one thing so it is one colour: ink. The dot
                   stays the service, on every row, which is the only job it had. */
                outline: m.unread ? "1.5px solid var(--color-ink)" : "none", outlineOffset: -1,
                ["--delay" as string]: `${Math.min(240, i * 40)}ms`,
              }}>
                <button type="button" onClick={() => setOpenId(on ? null : m.id)} aria-expanded={on}
                  style={{ width: "100%", textAlign: "left", display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 12, alignItems: "center", padding: "12px 15px" }}>
                  <span aria-hidden style={{ width: 8, height: 8, borderRadius: 2, background: svc.hue }} />
                  <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                    <span style={{ display: "flex", gap: 9, alignItems: "baseline", minWidth: 0 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 650, whiteSpace: "nowrap" }}>{m.from}</span>
                      <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.address}</span>
                    </span>
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.subject}</span>
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                    {m.found && m.found.act !== "watch" && !acted && (
                      <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--color-brand-ink)" }}>worth acting on</span>
                    )}
                    {acted && <span style={{ fontSize: 11, fontWeight: 650, color: "var(--color-verified-deep)" }}>{acted}</span>}
                    <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{ago(m.at)}</span>
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div
                      initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }} exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.26, 0.02, 0.23, 0.94] }} style={{ overflow: "hidden" }}
                    >
                      <div style={{ padding: "0 15px 15px", display: "grid", gap: 12, borderTop: "1px solid var(--color-line-2)", paddingTop: 13 }}>
                        <p style={{ fontSize: 13.5, lineHeight: 1.55, color: "var(--color-ink)", margin: 0, maxWidth: "70ch" }}>{m.body}</p>

                        {m.found && (
                          <div style={{ display: "grid", gap: 9, padding: 14, borderRadius: "var(--r-xs)", background: SURFACE_HUE.analyst.room }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                              <Icon name="analyst" size={13} />
                              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: SURFACE_HUE.analyst.deep }}>
                                What it established
                              </span>
                            </span>
                            <span style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.45, color: SURFACE_HUE.analyst.deep }}>{m.found.line}</span>
                            {/* the source before the suggestion, every time */}
                            <span style={{ fontSize: 12, lineHeight: 1.45, color: SURFACE_HUE.analyst.deep, opacity: 0.8 }}>{m.found.source}</span>
                            <span style={{ fontSize: 13, lineHeight: 1.5, color: SURFACE_HUE.analyst.deep, paddingTop: 5, borderTop: `1px solid color-mix(in srgb, ${SURFACE_HUE.analyst.deep} 16%, transparent)` }}>
                              {m.found.suggestion}
                            </span>
                          </div>
                        )}

                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                          {m.found && m.found.act !== "watch" && !acted && (
                            <button type="button" onClick={() => setDone((d) => ({ ...d, [m.id]: ACTED[m.found!.act] }))}
                              className="os-act" style={{
                                display: "inline-flex", alignItems: "center", gap: 9, height: 36, padding: "0 16px",
                                borderRadius: "var(--r-pill)", background: SURFACE_HUE.analyst.solid, color: "#fff",
                                fontSize: 13, fontWeight: 650,
                              }}>
                              {ACT_LABEL[m.found.act]}
                              <span className="fig" style={{ fontSize: 11, opacity: 0.82 }}>{m.found.cost ? `${m.found.cost}c` : "free"}</span>
                            </button>
                          )}
                          {/* §Z6 · the other view of the same message */}
                          <Link href="/clerk" className="os-act" style={{
                            display: "inline-flex", alignItems: "center", gap: 8, height: 36, padding: "0 15px",
                            borderRadius: "var(--r-pill)", background: SURFACE_HUE.clerk.room, color: SURFACE_HUE.clerk.deep,
                            fontSize: 13, fontWeight: 650,
                          }}>
                            <Icon name="clerk" size={14} /> Ask the Clerk instead
                          </Link>
                          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                            A draft waits for you. Nothing is sent from here.
                          </span>
                          {/* §Z7 · a flow can do this one without being asked */}
                          <Link href="/flows" className="os-act" style={{
                            marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 7, height: 30, padding: "0 12px",
                            borderRadius: "var(--r-pill)", background: SURFACE_HUE.flows.room, color: SURFACE_HUE.flows.deep,
                            fontSize: 12, fontWeight: 650,
                          }}>
                            <Icon name="split" size={13} /> Do this automatically
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

const fchip: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 7, height: 30, padding: "0 12px",
  borderRadius: "var(--r-pill)", fontSize: 12.5, fontWeight: 650,
  transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
};
const ACT_LABEL: Record<string, string> = {
  draft: "Draft a reply", intro: "Ask for the introduction", job: "Post the drafted job", watch: "Watch",
};
const ACTED: Record<string, string> = {
  draft: "drafted, waiting on you", intro: "asked", job: "posted", watch: "watching",
};
