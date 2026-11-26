// Everywhere you can get to, as the prototype's switcher draws it (legacy/src/components/Switcher.tsx, user 2026-11-25: "do it like this,
// simple tabs with icons, title and a one-line description"): the places as a progression, top to bottom. What every company has from the
// first day; what its first job, its first money and its first confirmed job open (../unlock); then House, the plan Business analytics
// belongs to; then the account's own doors. Each stage says whether you are there; each place is a tinted tile with its icon, its name and
// one line, or a grey one under a lock that says how it opens. Typing narrows every stage to the places that match. Drawn in the app's own
// look, not the prototype's colours (user 2026-11-25): the panel's surface tiles with the icon in its group's room, the app's pill for each
// stage, and the brand for where you are and what is done.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { Lock } from "@/ui/RailNav";
import { PLACE_GROUPS, PREMIUM, filterPlaces, type Place, type PlaceGroup } from "./places";
import { PLACE_ICON } from "./PlacesList";
import { lockOf, STEPS, stepOf } from "../unlock";

/** Each place's group colour (./places), the colour its icon wears everywhere places are listed. */
const GROUP_HUE: Record<string, PlaceGroup["hue"]> = Object.fromEntries(PLACE_GROUPS.flatMap((g) => g.places.map((p) => [p.path, g.hue])));

/** One line a tile says, a few words long (the prototype's notes; the guide's longer line stays for /search and the assistant). */
const NOTE: Record<string, string> = {
  "/": "what waits on you today", "/market": "read every open job", "/market/saved": "jobs and searches you kept", "/directory": "every company, by confirmed work",
  "/directory/shortlist": "companies you set aside", "/prices": "what each kind of work settles at", "/jobs/new": "say what you need, the price and the date",
  "/premium": "what each plan allows", "/assistant": "answers from finished work", "/work": "take a job, or issue one", "/projects": "each project and what it waits on",
  "/studio": "one sentence, cut into jobs", "/inbox": "people, rooms and messages", "/inbox/requests": "what was asked of you, and by you",
  "/money": "held, owed and settled", "/record": "your history, written by the work", "/wire": "what just happened", "/network": "your edges, as they appear",
  "/race": "four boards", "/societies": "rooms that decide who gets in", "/societies/new": "start a room, choose its door", "/seo": "SEO & GEO and project analytics",
  "/notifications": "everything that needs you", "/settings": "you, your company, sign-in", "/help": "answers, or a person", "/trust": "report, or follow a disagreement",
  "/promises": "the terms you accepted",
};

/** The order places take inside each stage (user 2026-11-25: "home, wire, market, studio, inbox, society, money and plans in this order",
 *  the stages kept); a place not named keeps its own order after them. */
const FIRST = ["/", "/wire", "/market", "/studio", "/inbox", "/societies", "/money", "/premium"];
const rank = (p: Place) => { const i = FIRST.indexOf(p.path); return i < 0 ? FIRST.length : i; };

type Stage = { tag: string; name: string; how: string; places: Place[]; reached: boolean; detail: string; buy?: { label: string; href: string } };

export function Stages({ q, locked, plan, onOpen }: { q: string; locked: Record<string, string>; /** the viewer's plan code */ plan: string | null; onOpen: () => void }) {
  const match = new Set(filterPlaces(q).flatMap((g) => g.places.map((p) => p.path)));
  const places = PLACE_GROUPS.filter((g) => g.id !== "account").flatMap((g) => g.places);
  const account = (PLACE_GROUPS.find((g) => g.id === "account")?.places ?? []).filter((p) => match.has(p.path));
  const house = Object.values(PREMIUM)[0]!;
  const onHouse = !!plan && house.has(plan);
  // a place a plan holds sits in the plan's stage; every other one in the step that opens it (none: the first day)
  const at = (p: Place) => (PREMIUM[p.path] ? 4 : (stepOf(p.path) ?? -1) + 1);
  const open = (ps: Place[]) => ps.every((p) => !lockOf(locked, p.path));
  const of = (i: number) => places.filter((p) => at(p) === i).sort((a, b) => rank(a) - rank(b)); // a stable sort: the rest keep their order
  const stages: Stage[] = [
    { tag: "01 · Open", name: "From the first day", how: "Nothing to earn: every company has these from its first sign-in.", places: of(0), reached: true, detail: "Open" },
    ...STEPS.map((s, i) => ({
      tag: `0${i + 2} · ${["Working", "Paid", "Standing"][i]}`, name: ["Once you have your first job", "When money first moves", "After your first confirmed job"][i]!,
      how: `${s.todo}.`, places: of(i + 1), reached: open(of(i + 1)), detail: open(of(i + 1)) ? "Open" : "Locked",
    })),
    { tag: "05 · House", name: house.plan, how: "The plan that reads your own business, market by market and project by project.", places: of(4),
      reached: onHouse, detail: onHouse ? "Your plan" : "A paid plan", buy: onHouse ? undefined : { label: `See ${house.plan}`, href: "/premium#plan-house" } },
  ];
  // a progression only goes forward: reaching a later step means every one before it is passed (legacy progression.ts)
  for (let i = 2; i >= 1; i--) if (stages[i + 1]!.reached && !stages[i]!.reached) stages[i] = { ...stages[i]!, reached: true, detail: "Open" };
  const here = [0, 1, 2, 3].filter((i) => stages[i]!.reached).pop() ?? 0;
  let n = 0;
  return (
    <div className="grid gap-0">
      {stages.map((st, si) => {
        const shown = st.places.filter((p) => match.has(p.path));
        if (!shown.length) return null;
        return (
          <section key={st.tag} aria-label={`${st.name}: ${st.detail}`} className="grid grid-cols-[34px_minmax(0,1fr)] gap-4">
            {/* the line down the side and the mark that says whether you got here */}
            <div aria-hidden className="relative grid justify-items-center">
              <span className={`absolute inset-y-0 w-0.5 ${st.reached ? "bg-brand" : "bg-line"}`} />
              <span className={`relative grid place-items-center size-[26px] mt-3.5 rounded-full ${st.reached ? "bg-brand text-[#1b1420]" : "bg-paper text-ink-3 shadow-[inset_0_0_0_2px_var(--color-line)]"}`}>
                {st.reached ? <Icon name="check" size={14} /> : <Lock />}
              </span>
            </div>
            <div className={`grid gap-3 pt-3 ${si === stages.length - 1 && !account.length ? "pb-1" : "pb-8"}`}>
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1.5 self-center h-6 px-2.5 rounded-full bg-sunk text-[12px] font-semibold text-ink"><span aria-hidden className={`inline-block w-[3px] h-[11px] rounded-[2px] ${st.reached ? "bg-brand" : "bg-ink-3"}`} />{st.tag}</span>
                <h3 className="font-display font-[800] text-[18px] tracking-[-0.02em] text-ink">{st.name}</h3>
                {si === here && <span className="self-center inline-flex items-center h-6 px-2.5 rounded-full bg-brand text-[#1b1420] text-[12px] font-semibold">You are here</span>}
              </div>
              <p className="text-[13px] leading-[1.45] text-ink-2 max-w-[74ch]">{st.how}</p>
              <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {shown.map((p) => {
                  const shut = lockOf(locked, p.path) ?? (si === 4 && !st.reached ? `Part of ${house.plan}.` : null);
                  return <Tile key={p.path} p={p} why={shut} i={n++} onOpen={onOpen} />;
                })}
              </div>
              {st.buy && <Link href={st.buy.href} onClick={onOpen} data-place className="justify-self-start inline-flex items-center gap-2 h-10 px-[18px] rounded-full bg-brand text-[#1b1420] hover:bg-brand-lo text-[13px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><Icon name="crown" size={14} />{st.buy.label}<span aria-hidden>→</span></Link>}
            </div>
          </section>
        );
      })}
      {account.length > 0 && (
        <section aria-label="Your account" className="grid gap-3 pl-[50px] pt-2">
          <h3 className="font-display font-[800] text-[18px] tracking-[-0.02em] text-ink">Your account</h3>
          <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{account.map((p) => <Tile key={p.path} p={p} why={null} i={n++} onOpen={onOpen} />)}</div>
        </section>
      )}
    </div>
  );
}

/** A place as the panel has always drawn it: a surface card, its icon in its group's room, its name, one line and an arrow; under a lock,
 *  dashed and grey, saying how it opens. */
function Tile({ p, why, i, onOpen }: { p: Place; why: string | null; i: number; onOpen: () => void }) {
  const h = GROUP_HUE[p.path] ?? PLACE_GROUPS[0]!.hue;
  const icon = PLACE_ICON[p.path] ?? "arrow";
  if (why) return (
    // not a link and no data-place: the quick find's arrow keys pass over it
    <div className="place-locked grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] p-4 min-h-[84px] border border-dashed border-line" style={{ "--i": i } as React.CSSProperties}>
      <span aria-hidden className="row-span-2 relative grid place-items-center size-10 rounded-[12px] bg-sunk text-ink-3"><span className="grid opacity-50"><Icon name={icon} size={18} /></span>
        <span className="absolute -bottom-1 -right-1 grid place-items-center size-[18px] rounded-full bg-paper text-ink-2 shadow-[0_0_0_1px_var(--color-line)]"><Lock /></span></span>
      <span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink-2">{p.name}<span className="sr-only">, not open yet</span></span>
      <span className="text-[12.5px] leading-[1.4] text-ink-3">{why}</span>
    </div>
  );
  return (
    <Link href={p.path} onClick={onOpen} data-place className="place-tile group grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 content-start rounded-[20px] bg-surface p-4 min-h-[84px] outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
      style={{ "--hue": h.solid, "--room": h.room, "--i": i } as React.CSSProperties}>
      <span aria-hidden className="place-icon row-span-2 grid place-items-center size-10 rounded-[12px]" style={{ background: h.room, color: h.deep }}><Icon name={icon} size={18} /></span>
      <span className="flex items-start gap-2 min-w-0"><span className="text-[14px] font-bold leading-tight tracking-[-0.01em] text-ink min-w-0">{p.name}</span><span aria-hidden className="place-go ml-auto text-[13px]" style={{ color: h.deep }}>&rarr;</span></span>
      <span className="text-[12.5px] leading-[1.4] text-ink-2">{NOTE[p.path] ?? p.what}</span>
    </Link>
  );
}
