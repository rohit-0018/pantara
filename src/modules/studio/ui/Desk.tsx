// The Studio's desk (legacy/src/app/make "Make the work"): one sentence in, priced jobs out. The room in the Studio's hue, the
// sentence box as the one thing on it, the credits a cut costs on the box itself, and what is already behind the desk counted.
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { PRoom, Label, Fig } from "@/ui/proto";
import { Field, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { decomposeAction } from "@/app/_actions/studio";
import type { StudioDesk } from "../studio-queries";
import { STUDIO_HUE } from "./hue";

export function Desk({ d, actor }: { d: StudioDesk; actor: Actor }) {
  const can = allowed(actor, "job.post", null);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const { credits, counts } = d;
  return (
    <PRoom tone="hue" hue={STUDIO_HUE} as="header" className="grid gap-7">
      <div className="grid gap-3 justify-items-center text-center">
        <Label>Say what you need</Label>
        <h1 className="font-display font-[800] tracking-[-0.04em] leading-[0.92] text-[40px] md:text-[60px]">The Studio</h1>
        <p className="text-[15px] leading-[1.5] max-w-[60ch]">Say what you need in plain words. It is cut into jobs from trades that have been written up, priced from what that work has settled at here, and it refuses when it cannot do that honestly.</p>
      </div>
      <div className="w-full max-w-[760px] mx-auto">
        {can.ok ? (
          <ActForm gate={canAct} action={decomposeAction} submit={`Cut it into jobs · ${credits.decompose} credit${credits.decompose === 1 ? "" : "s"}`} tone="brand" className="rounded-[20px] bg-surface p-5 md:p-6 grid gap-3 text-ink" >
            <Field label="What do you need?" hint={`${credits.balance} credits this month. A cut that refuses costs nothing.`}><Textarea name="objective" rows={4} maxLength={4000} required placeholder="Take our settlement layer to mainnet with an audit and a position dashboard." /></Field>
          </ActForm>
        ) : <p className="rounded-[20px] bg-surface p-5 text-[14px] text-disputed-deep">{can.why}</p>}
        <p className="mt-3 text-[12.5px] text-center leading-[1.5]">Change the sentence to cut it again. Nothing is posted until you say so. A price is the median of settled jobs of the same type; where the record is thin, the row carries none.</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5 pt-5" style={{ boxShadow: "inset 0 1px 0 var(--room-line)" }}>
        <Fig value={credits.balance} label="credits this month" size={28} />
        <Fig value={credits.decompose} label={`credit${credits.decompose === 1 ? "" : "s"} a cut costs`} size={28} />
        <Fig value={counts.draft} label={`cut${counts.draft === 1 ? "" : "s"} not posted yet`} size={28} />
        <Fig value={counts.posted} label={`cut${counts.posted === 1 ? "" : "s"} posted as work`} size={28} />
      </div>
    </PRoom>
  );
}
