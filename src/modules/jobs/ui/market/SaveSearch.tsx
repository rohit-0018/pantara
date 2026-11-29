// "Save this search", folded into one quiet control beside the count: a name is all it asks; the filters on the page are what is saved.
import { toMinor } from "@/core/money";
import { Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { saveSearchAction } from "@/app/_actions/jobs";

type SP = Record<string, string | undefined>;

export function SaveSearch({ sp, currency, gate, label = "Save this search", note = "You are told when something new matches. A lens or a society is not saved.", placeholder = "Name it, e.g. Audits under 5k" }: { sp: SP; /** the currency the page reads a price range in */ currency?: string; gate: { ok: true } | { ok: false; why: string };
  /** the control's words where it is not the Market's (Capital: raise alerts) */ label?: string; note?: string; placeholder?: string }) {
  const min = sp.min ? toMinor(sp.min) : null; const max = sp.max ? toMinor(sp.max) : null;
  return (
    <details className="group relative text-[13px]">
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-sunk hover:bg-line px-3.5 h-9 font-semibold">{label}<span aria-hidden className="transition-transform group-open:rotate-180">▾</span></summary>
      <div className="mt-2 md:absolute md:right-0 md:z-10 md:w-[340px] rounded-[20px] bg-surface p-4 grid gap-1 border border-line">
        <ActForm gate={gate} action={saveSearchAction} submit="Save" tone="dark" follow={false} className="grid gap-2 [&>div]:mt-1">
          <Input name="name" required maxLength={80} placeholder={placeholder} aria-label="Name this search" />
          {sp.q && <input type="hidden" name="q" value={sp.q} />}{sp.field && <input type="hidden" name="field" value={sp.field} />}{sp.state && <input type="hidden" name="state" value={sp.state} />}{sp.pay && <input type="hidden" name="paymentKind" value={sp.pay} />}{sp.due && <input type="hidden" name="dueBefore" value={sp.due} />}
          {min !== null && <input type="hidden" name="priceMin" value={min.toString()} />}{max !== null && <input type="hidden" name="priceMax" value={max.toString()} />}{currency && <input type="hidden" name="currency" value={currency} />}
          <p className="text-[12.5px] text-ink-2">{note}</p>
        </ActForm>
      </div>
    </details>
  );
}
