// The card the job becomes, drawn from what is typed so far: the picture face the Market feed draws (the chosen picture or the field's
// colours, the title, Open, the price), then the checks and who sees it. Under it, what is still missing before Post can work.
import { toMinor } from "@/core/money";
import { Money, StateMark, Label, type Hue } from "@/ui/proto";
import { PostFace } from "../market/PostFace";
import { CompetitionMark } from "../CompetitionMark";
import { paysWords } from "../market/words";
import { heldRailSays, type PaymentTerms } from "../../schema";
import { cardAccent, cardTint } from "../card-bg";

/** The face before a field is picked: a quiet slate. */
const PREVIEW_HUE: Hue = { solid: "#5f7392", room: "#eaeef5", deep: "#2b3346" };

export type Live = { title: string; fieldId: string; typeCode: string; price: string; currency: string; deadline: string; criteria: string[]; visibility: string; hold: string; kinds: string[]; upfront: string; societyId: string; /** "Offer it to one company instead", as typed, without the @ */ invite?: string; /** the card's picture, "" for the field's colours */ cardBg?: string; /** "Make it a competition" is ticked (0081) */ competition?: boolean };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** The deadline as it was typed (a wall time in the member's zone), never moved through the browser's zone. */
const wall = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v); return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}, ${m[4]}:${m[5]}` : null; };
const SEE: Record<string, string> = { public: "Everyone", members: "Members only", society: "One society" };
const HOLD: Record<string, string> = { on_accept: "held when accepted", on_post: "held from posting", none: "paid outside Pantara" };

export function CardPreview({ live, field, typeName, code, society, ownHandle }: { live: Live; field?: { id: string; name: string; hue: Hue }; typeName?: string; code?: string; society?: string; /** the poster's own handle: offering the job to it is refused */ ownHandle?: string | null }) {
  const minor = live.price ? toMinor(live.price) : null;
  const due = wall(live.deadline);
  const invite = live.invite?.trim().replace(/^@/, "").toLowerCase() || "";
  // what Post would refuse, said here first, so the card never reads "Ready to post" over a refusal (walkthrough 2026-10-24 P9, P11)
  const own = !!invite && !!ownHandle && invite === ownHandle.toLowerCase();
  const wrong = [own ? "It is offered to your own company: offer it to another company's handle, or leave that box empty." : null,
    heldRailSays(live.currency, { hold: live.hold as PaymentTerms["hold"], kinds: live.kinds as PaymentTerms["kinds"] })].filter((x): x is string => !!x);
  const missing = [!live.title && "a title", !field && "a field", (minor === null || minor <= 0n) && "a price"].filter(Boolean) as string[];
  // the card's lower part takes a breath of its picture's colour, as the Market's card does (client 2026-11-30; 2026-12-01: every picture,
  // not only the moving ones): the picture's own strongest colour (card-bg accent), else the field's
  const tint = cardAccent(live.cardBg || null, field?.hue ?? PREVIEW_HUE);
  return (
    <div className="grid gap-3">
      <Label>How it shows on the market</Label>
      <article className="rounded-[24px] bg-surface overflow-hidden grid min-w-0">
        {/* the picture face, as the Market feed draws it */}
        <PostFace cardBg={live.cardBg || null} hue={field?.hue ?? PREVIEW_HUE} fieldId={field?.id ?? "··"} fieldName={field?.name ?? "Pick a field"}
          title={live.title || "Your title goes here"}
          corner={<StateMark state="open" size="sm" />}
          money={<span className="flex items-baseline gap-x-2.5 gap-y-1.5 flex-wrap">
            {minor !== null && minor > 0n ? <Money minor={minor} currency={live.currency} size={22} weight={800} tone="var(--face-ink)" className="font-display" /> : <span className="text-[13px]" style={{ color: "var(--face-ink)" }}>no price yet</span>}
            <span className="rounded-full px-2.5 py-[3px] text-[12px] font-semibold" style={{ background: "rgb(var(--face-fade) / .55)", color: "var(--face-ink)", boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--face-ink) 24%, transparent)" }}>{paysWords({ hold: live.hold, upfrontPct: Number(live.upfront || 0) })}</span>
          </span>} />
        <div className="p-5 grid gap-3 transition-[background-color] duration-300 motion-reduce:transition-none" style={{ backgroundColor: cardTint(tint) }}>
        <div className="flex items-center gap-2 flex-wrap text-[12px] text-ink-3"><span className="font-mono whitespace-nowrap">{code ?? "new"}</span>{typeName && <span>· {typeName}</span>}{live.competition && <CompetitionMark />}</div>
        {live.criteria.length > 0 && (
          <ul className="grid gap-1 text-[12.5px] text-ink-2">
            {live.criteria.slice(0, 4).map((c, i) => <li key={i} className="flex gap-2 items-start"><span aria-hidden className="mt-[3px] w-3 h-3 rounded-[4px] border-2 border-line shrink-0" /><span className="break-words min-w-0">{c}</span></li>)}
            {live.criteria.length > 4 && <li className="pl-5 text-ink-3">and {live.criteria.length - 4} more</li>}
          </ul>
        )}
        <div className="flex justify-between gap-2 flex-wrap text-[11.5px] text-ink-3 pt-2" style={{ boxShadow: `inset 0 1px 0 color-mix(in srgb, ${tint} 24%, var(--color-line))` }}>
          <span>{due ? `due ${due}` : "no deadline"}</span>
          <span>{invite ? `Offered to @${invite} only` : live.visibility === "society" && society ? society : SEE[live.visibility] ?? live.visibility} · {HOLD[live.hold] ?? live.hold}</span>
        </div>
        </div>
      </article>
      {invite && !own && <p className="text-[12.5px] text-ink-2">Not on the market: only @{invite} is offered it, and only they can take it.</p>}
      {wrong.map((w) => <p key={w} className="text-[12.5px] font-semibold text-disputed-deep">{w}</p>)}
      <p className={`text-[12.5px] ${missing.length || wrong.length ? "text-ink-2" : "text-verified-deep font-semibold"}`}>{missing.length ? `Still needs ${missing.join(", ").replace(/, ([^,]*)$/, " and $1")}.` : wrong.length ? "Not ready yet: fix the line above." : code ? "Ready to save." : "Ready to post."}</p>
    </div>
  );
}
