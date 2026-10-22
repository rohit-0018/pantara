import Link from "next/link";
import Form from "next/form";
import { Field, Input, Button } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { requestJoinAction, withdrawJoinRequestAction } from "@/app/_actions/onboarding-who";

type CompanyHit = {
  id: string;
  name: string;
  handle: string;
  trade: string | null;
  location: string | null;
};

type PendingReq = {
  id: string;
  company_id: string;
  company_name: string;
  company_handle: string;
  state: string;
  created_at: Date | string;
};

type Props = {
  query?: string;
  results?: CompanyHit[];
  pendingRequests?: PendingReq[];
};

export function FindStep({ query = "", results = [], pendingRequests = [] }: Props) {
  const pendingMap = new Map(pendingRequests.filter((r) => r.state === "pending").map((r) => [r.company_id, r]));

  return (
    <div className="grid gap-6 max-w-[640px]">
      {pendingRequests.filter((r) => r.state === "pending").length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-[12px] uppercase tracking-[0.08em] font-semibold text-ink-3">Your pending join requests</h3>
          <div className="grid gap-2">
            {pendingRequests
              .filter((r) => r.state === "pending")
              .map((r) => (
                <div key={r.id} className="rounded-[14px] bg-sunk px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
                  <div className="grid min-w-0 text-[13.5px]">
                    <span className="font-semibold text-ink">{r.company_name}</span>
                    <span className="text-[12px] text-ink-3">@{r.company_handle} · Waiting for owner to decide</span>
                  </div>
                  <ActForm action={withdrawJoinRequestAction} submit="Withdraw" tone="line" follow={false}>
                    <input type="hidden" name="requestId" value={r.id} />
                  </ActForm>
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="grid gap-4">
        <Form action="/start" scroll={false} className="flex gap-2 items-end">
          <input type="hidden" name="step" value="find" />
          <div className="flex-1">
            <Field label="Find your company" hint="Search by name or @handle">
              <Input name="q" defaultValue={query} placeholder="e.g. Northwind" required />
            </Field>
          </div>
          <Button type="submit" tone="dark" className="h-10 mb-0.5">
            Search
          </Button>
        </Form>

        {query && (
          <div className="grid gap-2">
            <h4 className="text-[12px] uppercase tracking-[0.08em] font-semibold text-ink-3">
              {results.length === 0 ? "No companies found" : `Companies matching "${query}"`}
            </h4>
            {results.length === 0 ? (
              <p className="text-[13.5px] text-ink-2">
                Could not find that company. You can <Link href="/start?step=company" className="underline font-semibold">set up your own company</Link> or double check the spelling.
              </p>
            ) : (
              <div className="grid gap-2">
                {results.map((c) => {
                  const req = pendingMap.get(c.id);
                  return (
                    <div key={c.id} className="rounded-[14px] bg-sunk p-4 flex items-center justify-between gap-3 flex-wrap">
                      <div className="grid min-w-0 text-[13.5px]">
                        <span className="font-semibold text-ink">{c.name}</span>
                        <span className="text-[12px] text-ink-3">
                          @{c.handle}
                          {c.location ? ` · ${c.location}` : ""}
                          {c.trade ? ` · ${c.trade}` : ""}
                        </span>
                      </div>
                      {req ? (
                        <span className="text-[12.5px] font-semibold text-ink-2">Request sent</span>
                      ) : (
                        <ActForm action={requestJoinAction} submit="Request to join" tone="brand" follow={false}>
                          <input type="hidden" name="companyId" value={c.id} />
                        </ActForm>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
