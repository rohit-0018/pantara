// Settings · Your cards (client call 2026-10-19, items 12–17): the work card and the social card side by side as others meet them, the
// social card's switch (posted or only you), and one plain form for it. Every item says who sees it, in words, beside it.
import { Field, Input, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/settings";
import { fmtDate } from "@/core/when";
import { SOCIAL_ITEMS, AUDIENCES, AUDIENCE_LABEL, audiences, isEmptyCard, type SocialCard } from "../../cards";
import { SocialFace, WORK_HUE, SOCIAL_HUE } from "../CardFaces";
import { SettingsRoom, Well } from "./SettingsRoom";

type Card = SocialCard & { shown: unknown; posted_at: Date | null };

export function CardsRoom({ me, role, card, tz }: { me: { name: string | null; headline: string | null; bio: string | null }; role: string | null; card: Card | null; tz: string }) {
  const c: SocialCard = card ?? { line: null, hobbies: [], causes: [], charities: [], goals: [], place: null };
  const who = audiences(card?.shown);
  const empty = isEmptyCard(c);
  const posted = !!card?.posted_at;
  const tag = (t: string, bg: string) => <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] rounded-full px-2 py-0.5" style={{ background: bg }}>{t}</span>;
  return (
    <SettingsRoom id="cards" title="Your cards" sub="A work card and a social card. People see the work side first and can flip to the social side once you post it.">
      <div className="grid md:grid-cols-2 gap-3 items-start">
        <div className="rounded-[22px] p-5 grid gap-3 content-start bg-surface border border-line" style={{ boxShadow: `inset 3px 0 0 ${WORK_HUE.solid}` }}>
          <div className="flex items-center justify-between gap-2"><b className="text-[15px]">{me.name ?? "Your name"}{role && <span className="font-normal text-ink-2"> · {role}</span>}</b>{tag("Work", WORK_HUE.room)}</div>
          {me.headline || me.bio ? (
            <div className="grid gap-1.5">
              {me.headline && <p className="text-[14px] font-semibold">{me.headline}</p>}
              {me.bio && <p className="text-[13.5px] text-ink-2 whitespace-pre-wrap">{me.bio}</p>}
            </div>
          ) : <p className="text-[13.5px] text-ink-2">Add a headline and a few words about your work.</p>}
          <a href="#account" className="justify-self-start text-[13px] font-semibold underline">Edit the work card</a>
        </div>
        <div className="rounded-[22px] p-5 grid gap-3 content-start" style={{ background: SOCIAL_HUE.room }}>
          <div className="flex items-center justify-between gap-2"><b className="text-[15px]">{me.name ?? "Your name"}</b>{tag(posted ? "Social · posted" : "Social · only you", "var(--color-surface)")}</div>
          <SocialFace card={c} who={Object.fromEntries(Object.entries(who).map(([k, a]) => [k, AUDIENCE_LABEL[a]]))} empty="Nothing here yet. Fill in the form below; it stays private until you post it." />
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
            <p className="text-[13px] min-w-0 flex-1">{posted ? `Posted on ${fmtDate(card!.posted_at!, tz)}. Each item shows to the people chosen beside it.` : empty ? "Starts switched off. Add something first." : "Only you see it. Post it when you are ready."}</p>
            {(posted || !empty) && (
              <ActForm action={A.postSocialCardAction} submit={posted ? "Take it down" : "Post my social card"} tone={posted ? "line" : "dark"} follow={false} className="[&>div]:mt-0">
                <input type="hidden" name="post" value={posted ? "no" : "yes"} />
              </ActForm>
            )}
          </div>
        </div>
      </div>
      <Well label="Social card">
        <ActForm action={A.socialCardAction} submit="Save the social card" keep tone="dark" className="grid gap-4">
          {SOCIAL_ITEMS.map((i) => {
            const v = c[i.key];
            return (
              <div key={i.key} className="grid md:grid-cols-[minmax(0,1fr)_200px] gap-3 items-start">
                <Field label={i.label} hint={i.hint}>
                  {i.list ? <Textarea name={i.key} rows={3} defaultValue={(v as string[]).join("\n")} />
                    : <Input name={i.key} defaultValue={(v as string | null) ?? ""} maxLength={i.max} />}
                </Field>
                <Field label="Who sees it">
                  <Select name={`shown.${i.key}`} defaultValue={who[i.key]} aria-label={`Who sees ${i.label}`}>
                    {AUDIENCES.map((a) => <option key={a} value={a}>{AUDIENCE_LABEL[a]}</option>)}
                  </Select>
                </Field>
              </div>
            );
          })}
        </ActForm>
      </Well>
    </SettingsRoom>
  );
}
