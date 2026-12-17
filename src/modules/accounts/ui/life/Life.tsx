// Pantara Life (Checklist 78-79, 82-83, design/58): the six first-time questions one at a time, each skippable; the card as someone reads
// it, with the identity check, the trust score and the badges the work card shows too, and a link to the work card for proof; the card's
// editor with each line's who-sees-it; the people list. Server components; the forms are ActForms.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { fmt } from "@/core/money";
import { answerLifeAction, saveLifeAction, draftLifeAction, setCofoundingAction, postLifeAction, askIntroAction } from "@/app/_actions/life";
import { LIFE_QUESTIONS, LIFE_LINES, LOOKING, PACE, RISK, SETTING, WORK_ROLES, AUDIENCES, AUDIENCE_LABEL, type LifeCard, type LifeLine, type LifeQuestion, type Audience } from "../../cards";
import type { TheirLife, LifePerson, MyLife } from "../../life-queries";
import type { PersonTrust } from "@/core/person-trust";

const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13.5px] min-w-0";
const chip = "inline-flex items-center h-7 px-3 rounded-full text-[12.5px] font-semibold bg-sunk text-ink-2";
const h = "text-[13px] font-semibold text-ink";
const lookingWord = (k: string) => LOOKING.find((l) => l.key === k)?.label ?? k;

function Picks({ name, options, on = [], type = "checkbox" }: { name: string; options: Record<string, string>; on?: string[]; type?: "checkbox" | "radio" }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(options).map(([k, label]) => <label key={k} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[13px] has-[:checked]:border-ink has-[:checked]:bg-sunk"><input type={type} name={name} value={k} defaultChecked={on.includes(k)} />{label}</label>)}
    </div>
  );
}
const lookingOptions = Object.fromEntries(LOOKING.map((l) => [l.key, l.label]));

/** The fields of one question; the editor draws all six. */
function QuestionFields({ q, c }: { q: LifeQuestion; c: LifeCard }) {
  switch (q) {
    case "looking": return <div className="grid gap-2"><Picks name="lookingFor" options={lookingOptions} on={c.lookingFor} /><input name="introTo" defaultValue={c.introTo ?? ""} maxLength={160} placeholder="If an introduction: to whom, or what kind of person" aria-label="An introduction to whom" className={field} /></div>;
    case "building": return <div className="grid gap-2"><input name="building" defaultValue={c.building ?? ""} maxLength={160} placeholder="A bakery that delivers before 7am" aria-label="What you are building" className={field} /><label className="inline-flex items-center gap-2 text-[13px]"><input type="checkbox" name="joinSomething" defaultChecked={c.joinSomething} />Nothing yet, I want to join something</label></div>;
    case "offer": return <textarea name="offer" defaultValue={c.offer ?? ""} maxLength={300} rows={3} placeholder="Opened two cafés; happy to mentor first-time owners." aria-label="What you can offer" className={field} />;
    case "commit": return (
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-[12.5px] text-ink-2">Hours a week<input name="hours" type="number" min={0} max={100} defaultValue={c.commit.hours ?? ""} className={field} /></label>
        <label className="grid gap-1 text-[12.5px] text-ink-2">Full-time from<input name="from" type="date" defaultValue={c.commit.from ?? ""} className={field} /></label>
        <label className="grid gap-1 text-[12.5px] text-ink-2">Money you could put in<span className="flex gap-1.5"><input name="money" inputMode="decimal" defaultValue={c.commit.money ? (Number(c.commit.money.minor) / 100).toString() : ""} placeholder="10000" className={`${field} w-full`} /><select name="currency" defaultValue={c.commit.money?.currency ?? "GBP"} aria-label="Currency" className={field}><option>GBP</option><option>EUR</option><option>USD</option></select></span></label>
        <fieldset className="grid gap-1 text-[12.5px] text-ink-2"><legend>Would you move?</legend><Picks name="wouldMove" type="radio" options={{ yes: "Yes", no: "No" }} on={c.commit.wouldMove === null ? [] : [c.commit.wouldMove ? "yes" : "no"]} /></fieldset>
      </div>
    );
    case "style": return (
      <div className="grid gap-2.5">
        <fieldset className="grid gap-1"><legend className="text-[12.5px] text-ink-2">Pace</legend><Picks name="pace" type="radio" options={PACE} on={c.style.pace ? [c.style.pace] : []} /></fieldset>
        <fieldset className="grid gap-1"><legend className="text-[12.5px] text-ink-2">Appetite for risk</legend><Picks name="risk" type="radio" options={RISK} on={c.style.risk ? [c.style.risk] : []} /></fieldset>
        <fieldset className="grid gap-1"><legend className="text-[12.5px] text-ink-2">In person or remote</legend><Picks name="setting" type="radio" options={SETTING} on={c.style.setting ? [c.style.setting] : []} /></fieldset>
        <fieldset className="grid gap-1"><legend className="text-[12.5px] text-ink-2">The part you like</legend><Picks name="roles" options={WORK_ROLES} on={c.style.roles} /></fieldset>
      </div>
    );
    case "outside": return (
      <div className="grid gap-2 sm:grid-cols-2">
        {([["hobbies", "Interests", c.hobbies], ["causes", "Causes", c.causes], ["sports", "Sports", c.sports], ["places", "Places", c.places]] as const).map(([k, label, v]) => (
          <label key={k} className="grid gap-1 text-[12.5px] text-ink-2">{label}<textarea name={k} defaultValue={v.join("\n")} rows={2} placeholder="One per line" className={field} /></label>
        ))}
      </div>
    );
  }
}

/** The first time someone opens Pantara Life: one question at a time, at most six, each skippable. */
export function LifeQuestions({ life }: { life: MyLife | null }) {
  const next = life?.next ?? "looking";
  const i = LIFE_QUESTIONS.findIndex((q) => q.key === next);
  const q = LIFE_QUESTIONS[i]!;
  const blank: LifeCard = life?.card ?? { line: null, lookingFor: [], introTo: null, building: null, joinSomething: false, offer: null, commit: { hours: null, from: null, money: null, wouldMove: null }, style: { pace: null, risk: null, setting: null, roles: [] }, hobbies: [], causes: [], sports: [], places: [], cofounding: false, investments: [] };
  return (
    <section aria-labelledby="lq-h" className="grid gap-4 rounded-[20px] border border-line bg-surface p-5 md:p-6 max-w-[720px]">
      <div className="grid gap-1">
        <span className="text-[12px] font-semibold text-ink-3">Question {i + 1} of {LIFE_QUESTIONS.length} · skip any you like</span>
        <h2 id="lq-h" className="text-[20px] font-semibold tracking-[-0.015em] text-ink">{q.ask}</h2>
        <p className="text-[13px] text-ink-2">{q.hint}</p>
      </div>
      <ActForm action={answerLifeAction} submit={i + 1 === LIFE_QUESTIONS.length ? "Finish" : "Next"} className="grid gap-3">
        <input type="hidden" name="question" value={q.key} />
        <QuestionFields q={q.key} c={blank} />
      </ActForm>
      <div className="flex flex-wrap gap-2"><SkipButton q={q.key} />{i + 1 < LIFE_QUESTIONS.length && <SkipButton q="rest" label="Skip the rest" />}</div>
      <p className="text-[12px] text-ink-3">Your answers make your Pantara Life card. Only you see it until you post it, and each line has its own setting for who sees it.</p>
    </section>
  );
}
function SkipButton({ q, label = "Skip" }: { q: string; label?: string }) {
  return <ActForm action={answerLifeAction} submit={label} tone="quiet" className="[&>div]:mt-0"><input type="hidden" name="question" value={q} /><input type="hidden" name="skip" value="yes" /></ActForm>;
}

/** The identity check, the trust score and the badges: the same ones the work card shows. */
export function TrustStrip({ trust, workHref }: { trust: PersonTrust; workHref: string | null }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {trust.identity && <span className={chip}>Identity checked</span>}
      {trust.score !== null && <span className={chip} title="Their company's Trust Score">Trust Score {trust.score}</span>}
      {trust.badges.accreditedRaiser && <span className={chip}>Accredited raiser</span>}
      {trust.badges.investor && <span className={chip}>{trust.badges.investor === "gold" ? "Investor Pro" : "Investor"}</span>}
      {workHref && <Link href={workHref} className="text-[12.5px] font-semibold underline underline-offset-2">See their work card for proof</Link>}
    </div>
  );
}

const commitWords = (c: LifeCard["commit"]) => [c.hours !== null && `${c.hours} hours a week`, c.from && `full-time from ${c.from}`, c.money && `could put in ${fmt(BigInt(c.money.minor), c.money.currency)}`, c.wouldMove !== null && (c.wouldMove ? "would move" : "would not move")].filter(Boolean).join(" · ");
const styleWords = (s: LifeCard["style"]) => [s.pace && PACE[s.pace], s.risk && RISK[s.risk], s.setting && SETTING[s.setting], s.roles.length && `likes ${s.roles.map((r) => WORK_ROLES[r].toLowerCase()).join(", ")}`].filter(Boolean).join(" · ");

/** A Life card's lines; only the lines given are drawn (the read already dropped the rest). */
export function LifeLines({ card, lines }: { card: LifeCard; lines: LifeLine[] }) {
  const has = (k: LifeLine) => lines.includes(k);
  const row = (label: string, v: React.ReactNode) => <div className="grid gap-0.5"><dt className="text-[12px] font-semibold text-ink-3">{label}</dt><dd className="text-[14px] text-ink [overflow-wrap:anywhere]">{v}</dd></div>;
  return (
    <dl className="grid gap-3">
      {has("line") && card.line && <p className="text-[15.5px] font-semibold leading-snug text-ink">{card.line}</p>}
      {has("cofounding") && card.cofounding && <span className={`${chip} justify-self-start bg-verified-room text-verified-deep`}>Open to co-founding</span>}
      {has("looking") && row("Looking for", [...card.lookingFor.map(lookingWord), card.introTo && `an introduction to ${card.introTo}`].filter(Boolean).join(" · "))}
      {has("building") && row("Building", card.building ?? "Nothing yet, wants to join something")}
      {has("offer") && row("Can offer", card.offer)}
      {has("commit") && row("Can commit", commitWords(card.commit))}
      {has("style") && row("How they like to work", styleWords(card.style))}
      {(["hobbies", "causes", "sports", "places"] as const).filter(has).map((k) => <div key={k}>{row(LIFE_LINES.find((l) => l.key === k)!.label, <span className="flex flex-wrap gap-1.5">{card[k].map((x) => <span key={x} className={chip}>{x}</span>)}</span>)}</div>)}
      {has("investments") && row("Past investments", <ul className="grid gap-0.5">{card.investments.map((x, i) => <li key={i}>{x.name}{x.year ? `, ${x.year}` : ""}{x.note ? ` · ${x.note}` : ""}</li>)}</ul>)}
    </dl>
  );
}

/** Someone's card, as this viewer may read it, with the one way to reach them from here: an introduction request. */
export function TheirCard({ life }: { life: TheirLife }) {
  return (
    <section aria-label={`${life.name}'s Pantara Life card`} className="grid gap-4 rounded-[20px] border border-line bg-surface p-5 md:p-6 max-w-[720px]">
      <div className="grid gap-2"><h1 className="text-[26px] font-[750] tracking-[-0.03em] text-ink">{life.name}</h1><TrustStrip trust={life.trust} workHref={life.workHref} /></div>
      <LifeLines card={life.card} lines={life.lines} />
      {!life.mine && (
        <ActForm action={askIntroAction} submit="Ask for an introduction" tone="dark" follow={false} className="grid gap-2 border-t border-line pt-3">
          <input type="hidden" name="personId" value={life.personId} />
          <textarea name="note" maxLength={400} rows={2} placeholder="Say why, in a line (optional)" aria-label="Why you would like to meet" className={field} />
        </ActForm>
      )}
      <p className="text-[12px] text-ink-3">{life.mine ? "This is your card as you see it; others see only the lines you chose for them." : "Looking at a card never tells its owner. Only an introduction request does."}</p>
    </section>
  );
}

/** Your own card: how it reads, the co-founding switch, posting, and the editor with each line's audience. */
export function MyCard({ life, name, trust, workHref }: { life: MyLife; name: string; trust: PersonTrust; workHref: string | null }) {
  const c = life.card;
  const all = LIFE_LINES.map((l) => l.key);
  return (
    <div className="grid gap-5 max-w-[860px]">
      <section aria-label="Your Pantara Life card" className="grid gap-4 rounded-[20px] border border-line bg-surface p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-2"><h2 className="text-[22px] font-[750] tracking-[-0.025em] text-ink">{name}</h2><TrustStrip trust={trust} workHref={workHref} /></div>
          <span className="flex flex-wrap gap-2">
            <ActForm action={setCofoundingAction} submit={c.cofounding ? "Open to co-founding: on" : "Open to co-founding: off"} tone={c.cofounding ? "dark" : "line"} follow={false} fleeting className="[&>div]:mt-0"><input type="hidden" name="on" value={c.cofounding ? "off" : "on"} /></ActForm>
            <ActForm action={postLifeAction} submit={life.posted ? "Take it down" : "Post my card"} tone={life.posted ? "line" : "brand"} follow={false} className="[&>div]:mt-0"><input type="hidden" name="post" value={life.posted ? "no" : "yes"} /></ActForm>
          </span>
        </div>
        <LifeLines card={c} lines={all} />
        <p className="text-[12.5px] text-ink-2">{life.posted ? "Posted. Others see each line as you set it below." : "Only you see it. Post it when you are ready."}{life.draftedAt ? " Pantara AI drafted the first line from your answers and links; change it as you like." : ""}</p>
      </section>
      <LifeEditor life={life} />
    </div>
  );
}

function Who({ k, a }: { k: LifeLine; a: Audience }) {
  return <select name={`shown.${k}`} defaultValue={a} aria-label={`Who sees ${LIFE_LINES.find((l) => l.key === k)!.label}`} className={`${field} text-[12.5px]`}>{AUDIENCES.map((x) => <option key={x} value={x}>{AUDIENCE_LABEL[x]}</option>)}</select>;
}

export function LifeEditor({ life }: { life: MyLife }) {
  const c = life.card, a = life.shown;
  const block = (k: LifeLine, label: string, body: React.ReactNode) => (
    <div className="grid gap-1.5 border-t border-line pt-3"><div className="flex items-center justify-between gap-2"><span className={h}>{label}</span><Who k={k} a={a[k]} /></div>{body}</div>
  );
  return (
    <section aria-labelledby="le-h" className="grid gap-3 rounded-[20px] border border-line p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="le-h" className="text-[17px] font-semibold text-ink">Change your card</h2>
        <ActForm action={draftLifeAction} submit="Let Pantara AI draft the first line" tone="quiet" follow={false} className="[&>div]:mt-0"><span /></ActForm></div>
      <ActForm action={saveLifeAction} submit="Save" keep className="grid gap-3">
        {block("line", "In a line", <input name="line" defaultValue={c.line ?? ""} maxLength={160} className={field} aria-label="In a line" />)}
        {block("cofounding", "Open to co-founding", <label className="inline-flex items-center gap-2 text-[13px]"><input type="checkbox" name="cofounding" defaultChecked={c.cofounding} />Show that I am open to co-founding</label>)}
        {block("looking", "What you are looking for", <QuestionFields q="looking" c={c} />)}
        {block("building", "What you are building", <QuestionFields q="building" c={c} />)}
        {block("offer", "What you can offer", <QuestionFields q="offer" c={c} />)}
        {block("commit", "How much you can commit", <QuestionFields q="commit" c={c} />)}
        {block("style", "How you like to work", <QuestionFields q="style" c={c} />)}
        <div className="grid gap-1.5 border-t border-line pt-3"><span className={h}>Outside work</span>
          <div className="flex flex-wrap gap-2 text-[12px] text-ink-3">{(["hobbies", "causes", "sports", "places"] as const).map((k) => <span key={k} className="inline-flex items-center gap-1">{LIFE_LINES.find((l) => l.key === k)!.label}: <Who k={k} a={a[k]} /></span>)}</div>
          <QuestionFields q="outside" c={c} />
        </div>
        {block("investments", "Past investments", <><textarea name="investments" defaultValue={c.investments.map((x) => [x.name, x.year ?? "", x.note ?? ""].filter((v) => v !== "").join(", ")).join("\n")} rows={3} placeholder="One per line: company, year, a note" aria-label="Past investments" className={field} /><span className="text-[12px] text-ink-3">For investors. Shown only to whom you choose; it starts at Only me.</span></>)}
      </ActForm>
    </section>
  );
}

export function LifePeopleList({ people, next, filter }: { people: LifePerson[]; next: string | null; filter: string }) {
  if (!people.length) return <p className="text-[13px] text-ink-2">Nobody here yet{filter ? " for that" : ""}. Cards show once their owners post them.</p>;
  return (
    <div className="grid gap-3">
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {people.map((p) => (
          <li key={p.personId} className="grid gap-1 rounded-[14px] border border-line bg-surface p-3.5 min-w-0">
            <Link href={`/life/${p.personId}`} className="font-semibold text-[14.5px] text-ink hover:underline truncate">{p.name}</Link>
            {p.line && <p className="text-[13px] text-ink-2 line-clamp-2">{p.line}</p>}
            {p.building && <p className="text-[12.5px] text-ink-3 truncate">Building {p.building}</p>}
            <span className="flex flex-wrap gap-1">{p.cofounding && <span className={`${chip} h-6 bg-verified-room text-verified-deep`}>Open to co-founding</span>}{p.lookingFor.slice(0, 3).map((k) => <span key={k} className={`${chip} h-6`}>{lookingWord(k)}</span>)}</span>
          </li>
        ))}
      </ul>
      {next && <Link href={`/life?${filter ? `${filter}&` : ""}after=${encodeURIComponent(next)}`} className="justify-self-start text-[13px] font-semibold underline underline-offset-2">More people</Link>}
    </div>
  );
}
