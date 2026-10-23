// Per-category preference rows (SPEC §Notifications · 4, 5; security cannot be turned off), as one matrix since the Settings revamp
// (2026-10-22): a kind per row, in the product as a switch and email as a three-way choice, each row saved the moment it changes, and a
// first row that sets every kind at once.
import { PRoom, H } from "@/ui/proto";
import { InstantForm } from "@/ui/InstantForm";
import { Switch, Choice } from "@/ui/Switch";
import { Icon } from "@/ui/icons";
import { prefAction, prefAllAction } from "@/app/_actions/notifications";
import { prefsOf } from "../queries";
import { CATEGORY_LABEL } from "../schema";

const EMAIL = [{ value: "each", label: "Each time" }, { value: "digest", label: "Hourly digest" }, { value: "off", label: "Off" }];
const grid = "grid gap-x-4 gap-y-2 items-center md:grid-cols-[minmax(0,1fr)_96px_284px_88px]";

export async function NotificationPrefs({ personId }: { personId: string }) {
  const prefs = await prefsOf(personId);
  const kinds = prefs.filter((p) => p.category !== "security");
  const same = new Set(kinds.map((p) => `${p.product}|${p.email}`)).size === 1 ? kinds[0] : undefined;
  return (
    <PRoom id="notifications" className="grid gap-5 scroll-mt-20">
      <H sub="Each kind of notice, in Pantara and by email: as each one happens, as an hourly digest, or not at all. A change saves the moment you make it.">Notifications</H>
      <div className="grid rounded-[24px] border border-line overflow-hidden">
        <InstantForm action={prefAllAction} className={`${grid} bg-sunk px-5 py-3.5`}>
          <b className="text-[14px]">Every kind at once</b>
          <Switch name="product" label="In Pantara, every kind" defaultChecked={same?.product ?? true} key={`all-p-${same?.product}`} />
          <Choice label="Email, every kind" name="email" value={same?.email ?? ""} options={EMAIL} key={`all-e-${same?.email}`} />
        </InstantForm>
        <div aria-hidden className={`${grid} hidden md:grid px-5 pt-3 pb-1 text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3`}><span>Kind</span><span>In Pantara</span><span>Email</span><span /></div>
        {kinds.map((p) => (
          <InstantForm key={p.category} action={prefAction} className={`${grid} px-5 py-3 border-t border-line-2 first-of-type:border-0`}>
            <input type="hidden" name="category" value={p.category} />
            <span className="text-[14px]">{CATEGORY_LABEL[p.category]}</span>
            <Switch name="product" label={`${CATEGORY_LABEL[p.category]} in Pantara`} defaultChecked={p.product} />
            <Choice label={`Email for ${CATEGORY_LABEL[p.category]}`} name="email" value={p.email} options={EMAIL} />
          </InstantForm>
        ))}
        {/* security notices are mailed as each happens, always (core/notify ALWAYS_EMAIL): nothing here to change */}
        <div className={`${grid} px-5 py-3.5 bg-sunk text-[13.5px] text-ink-2`}>
          <span className="grid gap-0.5"><span className="flex items-center gap-2.5 text-ink"><Icon name="lock" size={16} />{CATEGORY_LABEL.security}</span><span className="text-[12px]">Always on: they keep your account safe.</span></span>
          <span>On</span><span>Each time</span><span />
        </div>
      </div>
    </PRoom>
  );
}
