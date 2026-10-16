// What a company place shows a person who is not acting as a company, in place of a silent redirect to Settings
// (2026-10-16: "the work is redirecting to settings"). It says why, offers every company they belong to, and the way to make one.
import type { Actor } from "@/core/session";
import { companiesOf } from "@/modules/accounts/queries";
import { switchCompanyAction } from "@/app/_actions/settings";
import { ActForm } from "./ActForm";
import { PRoom, Label, Chip } from "./proto";

export async function NeedsCompany({ actor, place }: { actor: Actor; place: string }) {
  const mine = (await companiesOf(actor.personId)).filter((c) => c.state === "active" || c.state === "restricted");
  return (
    <div className="grid gap-5 pt-2">
      <PRoom tone="soft">
        <Label>{place}</Label>
        <h1 className="font-display font-[800] leading-[0.92] tracking-[-0.04em] text-[34px] md:text-[48px] mt-2">{place} belongs to a company.</h1>
        <p className="text-[15px] mt-3 max-w-[60ch]">
          {mine.length
            ? "You are signed in, but not acting as any company right now. Pick the one you want to work as; the page opens for it."
            : actor.operator
              ? "This account runs the platform and has no company of its own, so it holds no work, money or messages. It acts from the operator pages: press Home on the rail."
              : "You are signed in, but you are not on any company's account yet. Make one, or accept an invitation from one."}
        </p>
        {mine.length > 0 && (
          <div className="flex gap-2 flex-wrap mt-5">
            {mine.map((c) => (
              <ActForm key={c.id} action={switchCompanyAction} submit={`Act as ${c.name}`} tone="brand" follow={false}><input type="hidden" name="companyId" value={c.id} /></ActForm>
            ))}
          </div>
        )}
        <div className="flex gap-2 flex-wrap mt-5">
          <Chip href="/settings#companies">{mine.length ? "Your companies in Settings" : "Make a company"}</Chip>
          <Chip href="/market">Browse the market</Chip>
          <Chip href="/directory">Companies</Chip>
        </div>
      </PRoom>
      <p className="text-[13px] text-ink-2">Reading the market and the companies needs no company. Posting, taking work, money and messages are always done as one.</p>
    </div>
  );
}
