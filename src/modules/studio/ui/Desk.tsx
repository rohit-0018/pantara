// The Studio's desk (legacy/src/app/make "Make the work"): one sentence in, priced jobs out, in the order they have to happen. The
// room in the Studio's hue, the sentence box as the one thing on it, the cost on its button, and the trades already written up
// offered as sentences to start from.
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { PRoom, Label } from "@/ui/proto";
import { Field, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { decomposeAction } from "@/app/_actions/studio";
import { QUIET_HUE, type StudioDesk, type FieldHue } from "../studio-queries";
import { STUDIO_HUE } from "./hue";
import { TryTrades } from "./TryTrades";

const STEPS = [
  ["Say it", "One or two sentences, in your own words."],
  ["See the plan", "Jobs in the order they can start, each with a scope, checks and a price from settled work."],
  ["Post all or some", "Change any row first. Nothing goes out until you press Post."],
];

export function Desk({ d, actor, trades }: { d: StudioDesk; actor: Actor; trades: { label: string; title: string; field_id: string; own?: boolean }[] }) {
  const can = allowed(actor, "job.post", null);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const { credits } = d;
  const hue = (id: string) => (d.fields as Record<string, FieldHue>)[id]?.hue ?? QUIET_HUE;
  return (
    <PRoom tone="hue" hue={STUDIO_HUE} as="header" className="grid gap-7">
      <div className="grid gap-3 justify-items-center text-center">
        <Label>Say what you need</Label>
        <h1 className="font-display font-[800] tracking-[-0.04em] leading-[0.92] text-[40px] md:text-[60px]">The Studio</h1>
        <p className="text-[15px] leading-[1.5] max-w-[54ch]">Describe what you need. It comes back as priced jobs, in the order they have to happen.</p>
      </div>
      <div className="w-full max-w-[760px] mx-auto grid gap-4">
        {can.ok ? (
          <ActForm gate={canAct} action={decomposeAction} submit={`Cut it into jobs · ${credits.decompose} credit${credits.decompose === 1 ? "" : "s"}`} tone="brand" busy="Breaking it into jobs and pricing each from settled work; this can take a minute or more, so stay on the page" className="rounded-[20px] bg-surface p-5 md:p-6 grid gap-4 text-ink">
            <Field label="What do you need?" hint={`${credits.balance} credits left this month. A cut that cannot be done honestly is refused, and costs nothing.`}><Textarea name="objective" rows={3} maxLength={4000} required placeholder="Take our settlement layer to mainnet with an audit and a position dashboard." className="text-[16px]" /></Field>
            <TryTrades trades={trades.map((t) => ({ label: t.label, title: t.title, hue: hue(t.field_id), own: t.own }))} credits={credits.decompose} />
          </ActForm>
        ) : <p className="rounded-[20px] bg-surface p-5 text-[14px] text-disputed-deep">{can.why}</p>}
      </div>
      <ol className="grid sm:grid-cols-3 gap-3 w-full max-w-[760px] mx-auto">
        {STEPS.map(([t, s], i) => (
          <li key={t} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 items-baseline">
            <span aria-hidden className="font-mono text-[12px] font-bold row-span-2">{i + 1}</span>
            <span className="font-semibold text-[14px]">{t}</span>
            <span className="text-[12.5px] leading-[1.4]">{s}</span>
          </li>
        ))}
      </ol>
    </PRoom>
  );
}
