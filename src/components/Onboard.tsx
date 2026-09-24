"use client";
import * as React from "react";
import { readEmail, readPassword, MIN_PASSWORD } from "@/lib/credential";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, DomainMark } from "./prim";
import { SpringNum, StackBar, Dial } from "./draw";
import { Avatar } from "./Picture";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import type { DomainId } from "@/lib/types";
import { wayTo } from "@/lib/way";
import { toCapital } from "@/lib/answers";

/* MOTION SOURCE · a tick landing on a step.
   Scale-and-fade in on mount, Motion's exit-animation pattern
   (motion://examples/react/exit-animation, MotionScore S) used for entry only.
   Reduced motion holds the scale at 1 so the tick simply appears. */

/* Onboarding. None of it is for display: every answer is a field that decides
   what a member is shown and what they may join. Each step persists, so leaving
   returns you to the step you stopped at rather than to the beginning. */

/* ⛔ ROUND 25 · J3 · STEP ONE IS "YOUR ACCOUNT" AND IT IS STILL SIX STEPS.
   *His words: "Email and password and the email gets a one time code."* **The
   handle, the address and the password are the three facts that MAKE an account
   and they belong on one screen** — and adding a seventh step would have
   shifted every index in `READS` and `done`, which are keyed by position.
   ⚑ *That is the re-roll landmine's third form — a shifted POSITION — wearing
   different clothes, and `CLAUDE.md` §① says key it to what it is, not to where
   it sits. Here the cheapest correct answer was not to move anything.* */
const STEPS = ["Your account", "Person or company", "Fields", "Capital", "Who sees you", "Your first screen"] as const;

/* ─── ROUND 9V · V-F3 · WHERE THE ANSWER LANDS — Onboarding's signature ───────

   ⛔ WHAT IT IS AND WHY IT IS THIS. The tab's headline is **"Six answers, and
   none of them are decoration"**, and under it, in its own words: *"Each answer
   is a field something later reads: what you are shown, which doors you clear,
   how you settle."* **That is a promise about six answers and it was kept by a
   sentence.** Nothing on the page said which field, or what reads it.

   So each step names its destinations, and a destination lights the moment the
   answer that feeds it is given. By the sixth answer the reader has watched the
   claim come true eleven times instead of being asked to take it on trust.

   ⛔ IT IS BOUND TO A REAL EVENT, WHICH IS V-F3'S CONDITION: answering. And the
   destinations are not decoration either — every one is a route in this product
   that genuinely reads the field. A claim about where an answer lands, on the
   tab whose headline is that answers are not decoration, is the last place to
   invent one.

   MOTION SOURCE · a destination lighting uses the product's own `ui` token from
   `motion.theme.ts`, in `globals.css` — the same transition as every other
   state change here. ⛔ At rest, before anything is answered, every destination
   is drawn and unlit: the reader can see the whole of what the six answers
   reach before giving the first one, which is the honest order.               */
const READS: Record<number, { to: string; what: string }[]> = {
  0: [{ to: "/record", what: "every row you ever appear on" }, { to: "/wire", what: "how you are named on the wire" }],
  1: [{ to: "/market", what: "whether a job may be issued to you" }, { to: "/money", what: "how you get paid" }],
  2: [{ to: "/market", what: "which of the twelve fields you are shown first" }, { to: "/race", what: "the boards you have a place on" }],
  3: [{ to: "/societies", what: "the rooms whose stated bar you clear" }, { to: "/premium", what: "the caps you are against" }],
  4: [{ to: "/record", what: "what a stranger reads on your record" }],
  /* ⛔ `/` AND NOT `/home`. I wrote `/home` here in 9V and it is a 404 — the
     index is `/`. On the tab whose headline is "none of them are decoration",
     one of the eleven destinations pointed at nothing. Found by driving the
     route, not by reading the file: every other destination resolved, so
     nothing looked wrong. */
  5: [{ to: "/", what: "the screen you land on" }, { to: "/work", what: "what is waiting when you arrive" }],
};

export function Onboard({
  domains, societies, openCounts, invite,
}: {
  /** ⛔ ROUND 27 · K5 · THE TOKEN OUT OF THE LINK HE FORWARDED. *It travels
   *  with the eight answers rather than being asked for as a ninth question: a
   *  person who followed a link should not be made to copy a code out of it.* */
  invite?: string;
  domains: { id: DomainId; name: string; gloss: string; open: boolean }[];
  societies: {
    id: string; name: string; blurb: string; minDelivered: number; minStanding: number;
    route: "invitation" | "application" | "bar";
    bar: { capital: string[]; domains: string[]; entityKind: string[] | null } | null;
  }[];
  openCounts: Record<string, number>;
}) {
  const hue = SURFACE_HUE.onboarding;
  const [step, setStep] = React.useState(0);
  const [handle, setHandle] = React.useState("");
  const [kind, setKind] = React.useState<"person" | "organisation" | null>(null);
  const [picked, setPicked] = React.useState<DomainId[]>([]);
  const [capital, setCapital] = React.useState<string | null>(null);
  const [consent, setConsent] = React.useState<Record<string, string | null>>({ record: null, card: null, contact: null });
  const [finishedBy, setFinishedBy] = React.useState<"took" | "posted" | null>(null);
  const reduced = useReducedMotion();

  /* ⛔ ROUND NINE · "LEAVE NOW AND YOU COME BACK TO THIS STEP" WAS FALSE.
     Six answers in `useState` and no persistence of any kind — this file's own
     header comment repeated the claim. Measured: `localStorage`,
     `sessionStorage` and `cookie` were all empty; filling every step and
     navigating to `/market` and back gave "Step 1 of 6 · Handle", empty input,
     every chip unticked. Rule 13 in prose: a statement that does nothing.

     It persists now, on the same browser and to nobody else — the same shape
     `Frame.tsx` already uses for the equipped frame. The sentence beside the
     step label says what that actually means, because "you come back to this
     step" is a promise about a device, not about an account. */
  const KEY = "pantara.onboarding.v1";
  const [loaded, setLoaded] = React.useState(false);
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const v = JSON.parse(raw);
        if (typeof v.handle === "string") setHandle(v.handle);
        if (v.kind === "person" || v.kind === "organisation") setKind(v.kind);
        if (Array.isArray(v.picked)) setPicked(v.picked);
        if (typeof v.capital === "string") setCapital(v.capital);
        if (v.consent && typeof v.consent === "object") setConsent(v.consent);
        if (v.finishedBy === "took" || v.finishedBy === "posted") setFinishedBy(v.finishedBy);
        if (typeof v.step === "number") setStep(Math.max(0, Math.min(STEPS.length - 1, v.step)));
      }
    } catch { /* a browser that refuses storage still gets a working form */ }
    setLoaded(true);
  }, []);
  React.useEffect(() => {
    if (!loaded) return;
    try { window.localStorage.setItem(KEY, JSON.stringify({ handle, kind, picked, capital, consent, finishedBy, step })); }
    catch { /* as above */ }
  }, [loaded, handle, kind, picked, capital, consent, finishedBy, step]);

  /* ─── ROUND 22 · E1 · IS THIS HANDLE YOURS, ASKED AS YOU TYPE ─────────────
     ⛔ **refero flow `799` step 5 — the username is refused INSIDE the form.**
     *`E1`: "a funnel that takes eight answers and then refuses the first one is
     the worst failure this surface can have."* **So the verdict gates step one
     rather than the last press**, and the question is asked 300ms after the
     typing stops rather than on every keystroke.
     ⚑ The rule is `lib/handles.ts` and the writer reads the same file — one
     rule, two readers, so the field cannot say yes to something `/api/join`
     will refuse. */
  /* ⛔ ROUND 25 · J3 · THE CREDENTIAL, AND NEITHER IS OPTIONAL. *`lib/credential.ts`
     is the one home of both rules, read here and again inside `joinPantara` —
     `E1` paid for a handle checked in two places that disagreed about a
     hyphen.* **These are never written to a browser key**, which every other
     answer on this funnel was until round 22. */
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const mailSays = email.length ? readEmail(email) : null;
  const passSays = password.length ? readPassword(password) : null;
  const [verdict, setVerdict] = React.useState<null | { ok: boolean; why?: string }>(null);
  const [asking, setAsking] = React.useState(false);
  React.useEffect(() => {
    setVerdict(null);
    if (handle.length < 2) return;
    setAsking(true);
    const t = setTimeout(async () => {
      const r = await fetch(`/api/handle?h=${encodeURIComponent(handle)}`).catch(() => null);
      setAsking(false);
      if (!r || !r.ok) { setVerdict({ ok: false, why: "The record cannot be reached, so this cannot be checked yet." }); return; }
      setVerdict(await r.json().catch(() => ({ ok: false, why: "unreadable" })));
    }, 300);
    return () => { clearTimeout(t); setAsking(false); };
  }, [handle]);

  /* ⛔ ROUND 22 · E1 · AND THE LAST CONTROL IS AN ACT, NOT A LINK. */
  const [joining, setJoining] = React.useState(false);
  const [refused, setRefused] = React.useState<string | null>(null);

  const done = [
    handle.length >= 3 && verdict?.ok === true && readEmail(email).ok && readPassword(password).ok,
    kind !== null, picked.length > 0, capital !== null,
    Object.values(consent).every(Boolean), finishedBy !== null,
  ];
  const canNext = done[step];
  const complete = done.filter(Boolean).length;
  const firstUnanswered = done.findIndex((d) => !d) === -1 ? STEPS.length - 1 : done.findIndex((d) => !d);

  /* ⛔ AND THE CLEARS ARE COMPUTED FROM THE ANSWERS, which is the only place
     three of the five clauses exist. A room with no record behind it is cleared
     only when every leg of its bar is satisfied by what has actually been
     typed; a capital or field question not yet answered cannot satisfy one. */
  const clearsFor = societies.filter((s) => {
    if (s.route !== "bar" || !s.bar) return false;
    if (s.minDelivered > 0 || s.minStanding > 0) return false;      /* no record yet */
    /* ⛔ ROUND 32 · P3 · A BAR WITH NO CLAUSES IS NOT A BAR. *Found by driving
       this row's own fix: with the capital comparison corrected, the panel came
       back naming TWENTY rooms — `drive-…`, `probe-…`, `wall-…` — societies
       whose bar has an empty capital list, an empty domain list and no entity
       kind. Every one of them passes every clause, for everybody, because there
       are no clauses.*
       ⛔ **"Rooms whose door you already clear" is a claim about having
       ANSWERED something. A room with nothing to clear is not one you cleared**
       — and round nine's finding, which this code already paid for, is exactly
       that shape: a member told they had passed a bar they had not been
       measured against. *It came back wearing the opposite sign.* */
    if (!s.bar.capital.length && !s.bar.domains.length && !s.bar.entityKind?.length) return false;
    /* ⛔ ROUND 32 · P3 · TWO VOCABULARIES, AND THIS LINE COMPARED THEM RAW.
       *`capital` holds what the picker SHOWS — "£1m – £10m" — and `s.bar.capital`
       holds the record's band CODES — `["1m-10m", "over-10m"]`. They are never
       equal, so `clearsFor` was structurally `[]` for everybody, forever: the
       `<Stat>` below printed **0** under a promise, and the whole "Rooms whose
       door you already clear" panel was unreachable code.*
       ⚑ **`toCapital` has existed in `lib/answers.ts` since round 22 and the
       SERVER already uses it** — `joinPantara` runs the same answer through it
       before storing, so what is STORED was always right and only this screen
       was wrong. *A map with one reader is half a map.* */
    if (s.bar.capital.length) {
      const band = toCapital(capital);
      if (!band || !s.bar.capital.includes(band)) return false;
    }
    if (s.bar.domains.length && !s.bar.domains.some((d) => (picked as string[]).includes(d))) return false;
    if (s.bar.entityKind?.length && (!kind || !s.bar.entityKind.includes(kind))) return false;
    return true;
  }).map((s) => s.id);

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <Panel>
        <div style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "baseline" }}>
            <Label>Step {step + 1} of {STEPS.length} · {STEPS[step]}</Label>
            <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
              Leave now and this browser brings you back to this step.
            </span>
          </div>
          <StackBar height={8} total={STEPS.length} parts={[
            { label: "done", value: complete, hue: hue.solid },
            { label: "left", value: STEPS.length - complete, hue: "var(--color-sunk)" },
          ]} />
          {/* ⛔ 9V V-F3 · WHERE THE ANSWER LANDS. The headline promises six
              answers that are not decoration; this is the promise kept. */}
          <div className="ob-lands">
            {STEPS.map((_, i) => (READS[i] ?? []).map((r) => (
              <Link key={`${i}-${r.to}`} href={wayTo(r.to, false)} className="ob-land" data-lit={done[i] ? "true" : undefined}>
                <span className="ob-land-mark" aria-hidden />
                <span className="ob-land-what">{r.what}</span>
              </Link>
            )))}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {/* ⛔ ROUND NINE · `setStep(i)` WAS UNCONDITIONAL, so from a fresh
                page with nothing answered one click reached step 6 and the tab
                drew a finished account. You can go back to anything you have
                answered, and forward exactly one step past it — which is the
                only step there is anything to say about. */}
            {STEPS.map((s, i) => {
              const reachable = i <= firstUnanswered;
              return (
                <Chip key={s} active={step === i} onClick={reachable ? () => setStep(i) : undefined}
                  title={reachable ? undefined : `Answer ${STEPS[firstUnanswered].toLowerCase()} first`}
                  hue={done[i] ? STATE_HUE.verified : undefined}>{s}</Chip>
              );
            })}
          </div>
        </div>
      </Panel>

      <div>
        <div key={step} className="arrive" style={{ ["--rise" as string]: "0px" }}>
          <Panel>
            <div style={{ display: "grid", gap: 20 }}>
              {step === 0 && (
                <Field title="Claim a handle and set a password" why="The handle becomes the key of every row you ever appear on — standing, confirmations, settlements all point at it. You claim it once and it cannot be transferred.">
                  <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 8, height: 52, padding: "0 20px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", flex: 1, minWidth: 240 }}>
                      <span className="fig" style={{ fontSize: 17.5, color: "var(--color-ink-3)" }}>@</span>
                      <input value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ""))}
                        placeholder="yourname" className="fig" style={{ flex: 1, fontSize: 17.5 }} />
                    </span>
                    {handle.length >= 3 && (
                      <motion.span initial={{ scale: reduced ? 1 : 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                        <Avatar handle={handle} size={52} />
                      </motion.span>
                    )}
                  </div>
                  {/* ⛔ ROUND 22 · E1 · THE VERDICT, IN ONE LINE, WHERE THE TYPING IS.
                      refero screen `4c8c0436` says it twice — a summary above the
                      form and a mark on the field — and here the step IS the
                      field, so the two collapse into one line that carries both
                      the mark and the sentence. ⚑ The tinted ground is NOT taken:
                      `BRIEF-14`'s rule holds, and this product marks a state with
                      a rule in its own hue rather than a wash.
                      MOTION SOURCE · motion://examples/react/animate-presence-modes
                      (MotionScore S) — `mode="wait"` swaps one child for another
                      and waits for the exit, which is what a verdict moving
                      through checking → taken → yours is. */}
                  <AnimatePresence mode="wait" initial={false}>
                    {handle.length >= 2 && (
                      <motion.span key={asking ? "asking" : verdict?.ok ? "yes" : verdict ? "no" : "idle"}
                        initial={reduced ? false : { opacity: 0, y: -3 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? {} : { opacity: 0, y: 3 }}
                        transition={{ duration: 0.16, ease: [0, 0, 0.2, 1] }}
                        style={{
                          display: "inline-flex", alignItems: "baseline", gap: 8, fontSize: 13, lineHeight: 1.45,
                          borderLeft: `2px solid ${asking || !verdict ? "var(--color-line)"
                            : verdict.ok ? "var(--color-verified)" : "var(--color-delivered)"}`,
                          paddingLeft: 9,
                          color: verdict && !verdict.ok ? "var(--color-ink)" : "var(--color-ink-2)",
                        }}>
                        {asking || !verdict ? "Checking that one…"
                          : verdict.ok ? <><b style={{ fontWeight: 700 }}>@{handle} is free.</b> It is yours the moment you finish.</>
                          : verdict.why}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {handle.length >= 3 && (
                    <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                      Derived from the handle.
                    </span>
                  )}

                  {/* ⛔ ROUND 25 · J3 · THE ADDRESS AND THE PASSWORD, ON THE SAME
                      SCREEN AS THE HANDLE, because the three of them are what an
                      account IS. `notes/door-credential-sources.md` ③ — refero
                      `4fd4d6f2` (Zara, sign in): small uppercase labels and a
                      strict vertical rhythm, taken; its severity refused.
                      ⚑ AND EACH REFUSAL SITS UNDER ITS OWN FIELD, which is the
                      Bezi screen's rule (`notes/…` ②) and round sixteen's. */}
                  <span className="ob-cred">
                    <label htmlFor="ob-email">Email</label>
                    <input id="ob-email" type="email" autoComplete="email" value={email}
                      onChange={(e) => setEmail(e.target.value.trim())}
                      placeholder="you@example.com" />
                    {mailSays && !mailSays.ok && <i>{mailSays.why}</i>}

                    <label htmlFor="ob-pass">Password</label>
                    <input id="ob-pass" type="password" autoComplete="new-password" value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={`${MIN_PASSWORD} characters at least`} />
                    {passSays && !passSays.ok
                      ? <i>{passSays.why}</i>
                      : <em>A code goes to that address. Nothing on the account can act until it comes back.</em>}
                  </span>
                </Field>
              )}

              {step === 1 && (
                <Field title="Are you a person or a company?" why="A person and a company get paid differently, get checked differently, and sit differently on a contract. We would rather ask you now than guess later.">
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                    {(["person", "organisation"] as const).map((k) => (
                      <button type="button" key={k} onClick={() => setKind(k)} style={{ textAlign: "left" }}>
                        <div style={{
                          padding: 20, borderRadius: "var(--r-card)", display: "grid", gap: 6,
                          background: kind === k ? hue.room : "var(--color-sunk)",
                          outline: kind === k ? `2px solid ${hue.solid}` : "none", outlineOffset: -2,
                        }}>
                          <span style={{ fontSize: 15, fontWeight: 700 }}>{k === "person" ? "A person" : "A company"}</span>
                          <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                            {k === "person" ? "You settle as yourself." : "You settle as an entity, and it will need an entity check before it can be paid."}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </Field>
              )}

              {step === 2 && (
                <Field title="What do you work in?" why="These come from the same fixed list the Market filters on, so what you declare is directly comparable with a job's own field. It is not a text box.">
                  <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                    {domains.map((d) => (
                      <Chip key={d.id} hue={picked.includes(d.id) ? undefined : DOMAIN_HUE[d.id]} active={picked.includes(d.id)}
                        count={openCounts[d.id]}
                        onClick={() => setPicked((p) => p.includes(d.id) ? p.filter((x) => x !== d.id) : [...p, d.id])}>
                        {d.name}
                      </Chip>
                    ))}
                  </div>
                  {picked.length > 0 && (
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                      Your first screen will open on{" "}
                      <strong style={{ fontWeight: 700 }}>{picked.reduce((t, d) => t + (openCounts[d] ?? 0), 0)} open jobs</strong> in those fields.
                    </span>
                  )}
                </Field>
              )}

              {step === 3 && (
                <Field title="What capital is behind you?" why="A band, not a balance — and only the band is ever exposed. Room doors and capital filters test against it.">
                  <div style={{ display: "grid", gap: 10 }}>
                    {["None declared", "Under £50k", "£50k – £250k", "£250k – £1m", "£1m – £10m", "Over £10m"].map((c) => (
                      <button type="button" key={c} onClick={() => setCapital(c)} style={{ textAlign: "left" }}>
                        <div style={{
                          padding: "15px 18px", borderRadius: "var(--r-sm)", display: "flex", justifyContent: "space-between", alignItems: "center",
                          background: capital === c ? hue.room : "var(--color-sunk)",
                        }}>
                          <span style={{ fontSize: 15, fontWeight: 600 }}>{c}</span>
                          {capital === c && <Seal size={18} />}
                        </div>
                      </button>
                    ))}
                  </div>
                </Field>
              )}

              {step === 4 && (
                <Field title="Who can see you, and who can reach you?" why="There is no permissive default here. Nothing is chosen for you, and you cannot move on until you have chosen — because silence would otherwise become consent.">
                  <div style={{ display: "grid", gap: 16 }}>
                    {[
                      { k: "record", label: "Your record of confirmed work", opts: ["Anyone", "People we both know", "One room", "Only me"] },
                      { k: "card", label: "Your personal card", opts: ["Anyone", "People we both know", "One room", "Only me"] },
                      { k: "contact", label: "Who may contact you", opts: ["Anyone", "People we both know", "One room", "Nobody"] },
                    ].map((f) => (
                      <div key={f.k} style={{ display: "grid", gap: 9 }}>
                        <span style={{ fontSize: 13, fontWeight: 650 }}>{f.label}</span>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {f.opts.map((o) => (
                            <Chip key={o} active={consent[f.k] === o} onClick={() => setConsent((c) => ({ ...c, [f.k]: o }))}>{o}</Chip>
                          ))}
                        </div>
                      </div>
                    ))}
                    {!Object.values(consent).every(Boolean) && (
                      <Refusal label="Nothing is pre-selected">
                        All three are required.
                      </Refusal>
                    )}
                  </div>
                </Field>
              )}

              {step === 5 && (
                <Field title="Your first screen is already full" why="You arrive in a Market filtered to what you declared, and in the rooms whose doors you already clear. You are not shown an empty state and asked to fill it.">
                  <div style={{ display: "grid", gap: 16 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                      <Stat v={picked.reduce((t, d) => t + (openCounts[d] ?? 0), 0)} l="jobs waiting in your fields" hue={hue.solid} />
                      {/* ⛔ ROUND 32 · P3 · AND A ZERO HERE IS A SENTENCE, NOT A
                          FIGURE. *The panel's promise is "your first screen is
                          already full"; a bare `0` under it is the promise being
                          contradicted by the thing meant to evidence it.*
                          ⚑ **His standing ruling: a fresh empty account is
                          NORMAL** — so the honest answer is not a manufactured
                          number, it is what a member can do about it. *Round
                          nine's finding is the OPPOSITE fault and this code
                          already paid for it: an earlier version told a member
                          they cleared a room they did not, by reading two of the
                          five legs of the bar.* */}
                      {clearsFor.length > 0
                        ? <Stat v={clearsFor.length} l={clearsFor.length === 1 ? "room you already clear" : "rooms you already clear"} hue={SURFACE_HUE.societies.solid} />
                        : <div style={{ display: "grid", gap: 5, alignContent: "start" }}>
                            <Label tone={SURFACE_HUE.societies.deep}>Rooms</Label>
                            <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--color-ink-2)" }}>
                              None yet. A room opens on what you have delivered here, and nobody has delivered anything on their first day.
                            </span>
                          </div>}
                      <Stat v={0} l="confirmed deliveries" hue="var(--color-ink-4)" empty />
                    </div>

                    <div style={{ padding: 18, borderRadius: "var(--r-card)", background: "var(--color-sunk)", display: "grid", gap: 10 }}>
                      <Label>What your record says on day one</Label>
                      <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
                        <Dial score={0} lo={0} hi={0} size={96} empty />
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "44ch" }}>
                          <strong style={{ fontWeight: 700 }}>No record yet</strong> — not a low score. An absent history and a poor
                          one are different facts, and Pantara refuses to blur them. You start blank, not at the bottom.
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: 10 }}>
                      <Label>Onboarding finishes when you do one of these</Label>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
                        {([["took", "Take your first job"], ["posted", "Post your first ask"]] as const).map(([k, l]) => (
                          <button type="button" key={k} onClick={() => setFinishedBy(k)} style={{ textAlign: "left" }}>
                            <div style={{
                              padding: 20, borderRadius: "var(--r-card)", display: "grid", gap: 6,
                              background: finishedBy === k ? STATE_HUE.verified.room : "var(--color-sunk)",
                              outline: finishedBy === k ? "2px solid var(--color-verified)" : "none", outlineOffset: -2,
                            }}>
                              <span style={{ fontSize: 15, fontWeight: 700 }}>{l}</span>
                              <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                                Whichever you pick, your record says so.
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <Panel tone="sunk">
                      <div style={{ display: "grid", gap: 7 }}>
                        <Label>What is not asked yet</Label>
                        <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                          We check who you are the first time money moves, not today. It takes about two minutes when it comes.
                        </span>
                      </div>
                    </Panel>
                  </div>
                </Field>
              )}

              <div style={{ display: "flex", gap: 10, justifyContent: "space-between", flexWrap: "wrap", paddingTop: 4 }}>
                <Btn onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Back</Btn>
                {/* ⛔ ROUND 22 · E1 · THIS WAS A PLAIN LINK TO /market AND IT IS
                    THE WHOLE ROW. Eight answers, five admission clauses computed
                    live, and the last press NAVIGATED — no account was created
                    and nothing typed was kept.
                    ⚑ AND THE ARRIVAL IS THE MEMBER'S OWN RECORD, which is refero
                    flow `799` step 17: the funnel ends on the profile it just
                    made, in the state it is actually in. Landing a brand-new
                    member in somebody else's marketplace is the version that
                    reads as a redirect rather than as an arrival. */}
                {step === STEPS.length - 1
                  ? <Btn tone="brand" disabled={!canNext || joining}
                      onClick={async () => {
                        setJoining(true); setRefused(null);
                        const r = await fetch("/api/join", {
                          method: "POST", headers: { "content-type": "application/json" },
                          /* ⛔ ROUND 22 · E2 · EVERY ANSWER GOES WITH THE ACT.
                             They were written to a browser key and read by
                             nothing; the writer maps each one onto the field
                             `npm run answers` says it feeds. */
                          body: JSON.stringify({ handle, email, password, kind, picked, capital, consent, finishedBy, invite }),
                        }).catch(() => null);
                        /* ⛔ `ok` IS NOT AN ANSWER, IT IS A STATUS. Driven: a
                           cookieless POST to a route the public set had not been
                           told about was REDIRECTED to the front door, which
                           returns 200 — so `r.ok` was true, the funnel believed
                           it had made a member and navigated to a record that
                           did not exist. **The proof is that the answer names
                           the member it made.** */
                        const got = r && r.ok ? await r.json().catch(() => null) : null;
                        if (!got || got.handle !== handle) {
                          setJoining(false);
                          const said = got?.error ?? (r ? (await r.json().catch(() => ({}))).error : null);
                          setRefused(said ?? "The record could not be reached — nothing was created and nothing you typed is lost.");
                          return;
                        }
                        /* ⛔ ROUND 22 · E2 · AND THE BROWSER KEY STOPS BEING THE
                           TRUTH, WHICH IS THIS ROW'S OWN SENTENCE. `E1` left it
                           deliberately — it was the only copy of the answers
                           and a write path that deletes the only copy of
                           something it has not stored is the one unrecoverable
                           mistake available here. **The answers are rows now**,
                           so the key is a second store that can only disagree. */
                        try { window.localStorage.removeItem(KEY); } catch { /* private window */ }
                        /* ⛔ A FULL NAVIGATION, NOT A ROUTER PUSH: the session
                           cookie was set on this response and every surface
                           after it has to be rendered by a request that carries
                           it. */
                        /* ⛔ ROUND 30 · M3 · TO THE SCREEN THAT PROVES THE
                           ADDRESS, NOT TO THEIR OWN RECORD. *23 of the 26 acts
                           refuse until an address is proven, and `/verify` had
                           exactly ONE navigational link in the whole tree —
                           `lib/promises.ts:88`, two clicks from a footer.* **The
                           act has returned `/verify` as its href since it was
                           written; nothing read it.** */
                        window.location.href = typeof got.href === "string" ? got.href : "/verify";
                      }}>
                      {joining ? "Making you a member…" : "Finish — become a member"}
                    </Btn>
                  : <Btn tone="brand" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
                      {canNext ? "Next" : `Answer this first`}
                    </Btn>}
              </div>
              {refused && <span className="cmp-refused">{refused}</span>}
            </div>
          </Panel>
        </div>
      </div>

      {clearsFor.length > 0 && step >= 3 && (
        <Panel hue={SURFACE_HUE.societies}>
          <div style={{ display: "grid", gap: 10 }}>
            <Label tone={SURFACE_HUE.societies.deep}>Rooms whose door you already clear</Label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {clearsFor.map((sid) => <Chip key={sid} href={wayTo(`/society/${sid}`, false)}>{societies.find((x) => x.id === sid)?.name ?? sid}</Chip>)}
            </div>
            <span style={{ fontSize: 13, lineHeight: 1.45 }}>
              Every clause of their bar, against what you have answered so far — including the capital band and
              the fields, which is what this panel used to skip.
            </span>
          </div>
        </Panel>
      )}
    </div>
  );
}

function Field({ title, why, children }: { title: string; why: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gap: 7 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-0.028em" }}>{title}</h2>
        <p style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55, maxWidth: "68ch" }}>{why}</p>
      </div>
      {children}
    </div>
  );
}

function Stat({ v, l, hue, empty }: { v: number; l: string; hue: string; empty?: boolean }) {
  return (
    <div style={{ padding: 18, borderRadius: "var(--r-sm)", background: "var(--color-sunk)", display: "grid", gap: 4 }}>
      {empty
        ? <span className="display" style={{ fontSize: 24, color: "var(--color-ink-3)" }}>None</span>
        : <SpringNum value={v} size={24} weight={800} display tone={hue} />}
      <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.35 }}>{l}</span>
    </div>
  );
}
