// Templates are data an operator keeps (Checklist 32: "adding a new industry should need no developer time"): every platform template, how
// much it is used and how much it has learned, and a new one made from a plan cut in the operator's own Studio.
import Link from "next/link";
import { viewer } from "@/core/session";
import { fmtDate } from "@/core/when";
import { Room, Display, Lead, Card, Field, Input, Pill, Meta } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { opsTemplates } from "@/modules/studio/template-queries";
import { LEARN_AFTER } from "@/modules/studio/template-learning";
import { templateFromPlanAction } from "@/app/_actions/ops";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Templates" };

export default async function Templates() {
  await operatorOnly();
  const when = (await viewer())?.settings;
  const all = await opsTemplates();
  return (
    <Room>
      <Display>Templates</Display>
      <Lead className="mt-2">
        Each template is a researched plan the Studio starts from: its jobs with their prices, and the questions that fit it to a founder. Change one here and the
        next plan uses it; a release never writes over a template changed here. A job that {LEARN_AFTER} projects have finished prices from what it really cost.
      </Lead>
      <Card tone="sunk" className="mt-4">
        <Meta>A new industry</Meta>
        <p className="mt-1 text-[13px] text-ink-2">Cut the business in your own Studio first (ask it to research the costs), check the jobs, then paste the plan&rsquo;s link here. The template goes on the Studio&rsquo;s Templates row at once; add its questions on its page.</p>
        <ActForm action={templateFromPlanAction} submit="Make the template" tone="dark" className="mt-3 grid md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
          <Field label="The plan's link or id"><Input name="plan" required placeholder="https://…/studio/01…" /></Field>
          <Field label="Its name, as a founder says it"><Input name="title" required minLength={6} maxLength={120} placeholder="Open a dog grooming salon" /></Field>
        </ActForm>
      </Card>
      <div className="grid gap-2 mt-5">
        {all.map((t) => (
          <Card key={t.label} tone="sunk" className={`ops-st ops-st-${t.open ? "ok" : "off"} py-3 text-[13px]`}>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <Link className="font-[650] underline" href={`/ops/templates/${t.label}`}>{t.title}</Link> · {t.field}{!t.open && " (field closed)"} · {t.jobs} jobs · {t.questions} question{t.questions === 1 ? "" : "s"}
                {t.starter && <Pill className="ml-2">Templates row</Pill>}
                {t.editedAt && <Pill className="ml-2">changed {fmtDate(t.editedAt, when)}</Pill>}
              </div>
              <div className="text-ink-2">{t.plans} plan{t.plans === 1 ? "" : "s"} cut from it · {t.finished} job{t.finished === 1 ? "" : "s"} finished</div>
            </div>
          </Card>
        ))}
      </div>
    </Room>
  );
}
