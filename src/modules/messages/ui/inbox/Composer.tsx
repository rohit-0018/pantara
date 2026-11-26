// The one rounded composer at the foot of a conversation, drawn as Google's box (user 2026-11-27: "make it look as good as Google"): one
// calm pill holding, left to right, + (attach), the words, the mic and the Pantara AI pill. Once something is written or a file is
// picked, the Pantara AI pill draws itself in to a round persimmon Send arrow (AskPantara); the mic stays. A quiet ring on focus, no colour. The ActForm's own row is
// flattened into the form's grid (`contents`), so Send sits inside the pill and the act's sentence lands on the row under it. A file picked
// shows inside the pill, over the words (AttachField): the pill spans both rows, the first empty until a file is picked.
import "./thread-depth.css";
import { cx } from "@/ui/proto";
import { AttachField } from "./AttachField";
import { AskPantara } from "./AskPantara";
import { ComposerVoice } from "./ComposerVoice";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { ComposeBox } from "./ComposeBox";

const ARROW = <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

type Gate = { ok: true } | { ok: false; why: string };

const FORM = [
  "composer-form grid items-end gap-x-1 [&>div]:contents",
  // Send: a round persimmon arrow in the Pantara AI pill's place, over it; it grows out of the pill once there is something to send
  // (AskPantara marks the form data-ready; the morph is in thread-depth.css). Flat, as the pill is, so the two meet as one shape.
  "[&_button[type=submit]]:col-start-4 [&_button[type=submit]]:row-start-2 [&_button[type=submit]]:relative [&_button[type=submit]]:z-[2] [&_button[type=submit]]:mb-1 [&_button[type=submit]]:mr-1 [&_button[type=submit]]:size-10! [&_button[type=submit]]:p-0! [&_button[type=submit]]:self-end [&_button[type=submit]]:justify-self-end [&_button[type=submit]]:rounded-full! [&_button[type=submit]]:shadow-none!",
  // the act's sentence, under the pill
  "[&_p[aria-live]]:col-span-full [&_p[aria-live]]:row-start-3 [&_p[aria-live]]:px-2 [&_p[aria-live]:not(:empty)]:mt-1.5",
].join(" ");

export function Composer({ gate, action, hidden, file, required, about }: {
  gate: Gate; action: FormAction; hidden: Record<string, string>; /** an attachment may go with it */ file?: boolean; required?: boolean;
  /** what this message goes to, said over the box; none since 2026-11-27 (the pane's head names it) */ about?: React.ReactNode;
}) {
  return (
    <div className="thread-dock grid gap-2 shrink-0 border-t border-line-2 px-3 md:px-4 pt-3 pb-3">
      {about && <div className="flex items-center gap-2 min-w-0 px-1 text-[13px] text-ink-2">{about}</div>}
      {/* a viewer reads: the reason stands where the box would be (drawn here, not by ActForm, whose grid class would squeeze it) */}
      {!gate.ok ? <WhyNot why={gate.why} className="px-1" /> : <ActForm gate={gate} action={action} submit="Send" tone="brand" label={ARROW} className={cx(FORM, file ? "grid-cols-[auto_minmax(0,1fr)_auto_auto]" : "grid-cols-[0_minmax(0,1fr)_auto_auto]")}>
        {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        {file && <AttachField name="file" accept="application/pdf,image/png,image/jpeg,image/webp" label="Attach a PDF or image, up to 10 MB" />}
        {/* mk-composer kills the global persimmon :focus-visible outline (globals.css); the pill behind it takes a ring instead */}
        <ComposeBox name="body" rows={1} maxLength={4000} required={required} aria-label="Message" placeholder="Write a message"
          className={cx("peer mk-composer col-start-2 row-start-2 relative z-[1] min-w-0 min-h-12 max-h-40 [field-sizing:content] bg-transparent pr-2 py-3 text-[15px] leading-[1.45] text-ink placeholder:text-ink-3 outline-none resize-none", file ? "pl-1" : "pl-5")} />
        {/* inside the pill, after the words: voice, then AI mode, which becomes Send (user 2026-11-27) */}
        <ComposerVoice />
        <AskPantara />
        <span aria-hidden className="col-start-1 col-end-5 row-start-1 row-end-3 self-stretch rounded-[28px] bg-sunk shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow duration-150 peer-focus:shadow-[inset_0_0_0_1px_var(--color-ink-3)] motion-reduce:transition-none" />
      </ActForm>}
    </div>
  );
}
