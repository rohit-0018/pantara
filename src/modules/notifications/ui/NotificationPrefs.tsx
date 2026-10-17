// Per-category preference rows (SPEC §Notifications · 4, 5; security cannot be turned off).
import { Room, Meta, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { prefAction } from "@/app/_actions/notifications";
import { prefsOf } from "../queries";
import { CATEGORY_LABEL } from "../schema";

export async function NotificationPrefs({ personId }: { personId: string }) {
  const prefs = await prefsOf(personId);
  return (
    <Room id="notifications" as="section">
      <Meta>Notifications</Meta>
      <p className="text-[13.5px] text-ink-2 mt-2">Per category: in the product, and by email as each one happens, as an hourly digest, or not at all. Security notices always reach you, by email as each one happens.</p>
      <div className="grid gap-2 mt-4">
        {prefs.map((p) => (
          <ActForm key={p.category} action={prefAction} submit="Save" keep tone="line" follow={false} className="grid md:grid-cols-[1fr_auto_160px_auto] gap-3 items-center rounded-[12px] bg-sunk px-3 py-2 text-[13px]">
            <input type="hidden" name="category" value={p.category} />
            <span>{CATEGORY_LABEL[p.category]}</span>
            <label className="flex items-center gap-2"><input type="checkbox" name="product" defaultChecked={p.product} disabled={p.category === "security"} />{p.category === "security" && <input type="hidden" name="product" value="on" />} in product</label>
            {p.category === "security"
              // security notices are mailed as each happens, always (core/notify ALWAYS_EMAIL): a digest choice here would be ignored
              ? <><input type="hidden" name="email" value="each" /><span className="text-ink-2">emailed each time, always</span></>
              : <Select name="email" aria-label={`Email for ${CATEGORY_LABEL[p.category]}`} defaultValue={p.email} className="py-1.5"><option value="each">email each</option><option value="digest">hourly digest</option><option value="off">no email</option></Select>}
          </ActForm>
        ))}
      </div>
    </Room>
  );
}
