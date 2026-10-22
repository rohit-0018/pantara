"use client";
import { useState } from "react";
import Form from "next/form";
import { Field, Input, Button } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { requestJoinAction, withdrawJoinRequestAction } from "@/app/_actions/onboarding-who";
import type { Outcome } from "@/core/act";

type CompanyHit = {
  id: string;
  name: string;
  handle: string;
  trade: string | null;
  location: string | null;
  member_count?: string | number | bigint | null;
};

type PendingReq = {
  id: string;
  company_id: string | null;
  company_name: string;
  company_handle: string | null;
  company_website?: string | null;
  state: string;
  created_at: Date | string;
};

type Props = {
  query?: string;
  results?: CompanyHit[];
  pendingRequests?: PendingReq[];
};

export function FindStep({ query = "", results = [], pendingRequests = [] }: Props) {
  const [showManual, setShowManual] = useState(false);
  const [lastSentName, setLastSentName] = useState<string | null>(null);

  const pendingMap = new Map(
    pendingRequests
      .filter((r) => r.state === "pending")
      .map((r) => [r.company_id ?? r.company_name, r])
  );

  const activePending = pendingRequests.filter((r) => r.state === "pending");

  const onJoinDone = (o: Outcome, name: string) => {
    if (o.ok) {
      setLastSentName(name);
    }
  };

  return (
    <div className="grid gap-6 max-w-[620px]">
      {/* Search Input Bar */}
      <Form action="/start" scroll={false} className="flex gap-2 items-end">
        <input type="hidden" name="step" value="find" />
        <div className="flex-1">
          <Input
            name="q"
            defaultValue={query}
            placeholder="Dev Co"
            required
            className="w-full text-[15px] rounded-[14px] border border-line py-3 px-4 bg-surface"
          />
        </div>
        <Button type="submit" tone="dark" className="h-[46px] rounded-[14px] px-5">
          Search
        </Button>
      </Form>

      {/* Search Results */}
      {query && (
        <div className="grid gap-4">
          {results.length === 0 ? (
            <div className="rounded-[16px] bg-sunk/50 border border-line p-5 grid gap-3">
              <p className="text-[14px] text-ink-2">
                No company found for &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="text-left text-[14px] font-semibold text-ink underline hover:text-brand"
              >
                Not listed? Type its details
              </button>
            </div>
          ) : (
            <div className="grid gap-3">
              {results.map((c) => {
                const req = pendingMap.get(c.id);
                const count = Number(c.member_count ?? 1);
                const peopleText = `${count} ${count === 1 ? "person" : "people"}`;
                const subtext = [c.trade, peopleText].filter(Boolean).join(" · ");

                return (
                  <div key={c.id} className="grid gap-3">
                    <div className="rounded-[16px] border border-ink/80 bg-surface p-4 text-left shadow-sm">
                      <div className="font-display font-[700] text-[16px] text-ink leading-snug">
                        {c.name} · @{c.handle}
                      </div>
                      <div className="text-[13px] text-ink-2 mt-0.5">
                        {subtext}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 flex-wrap pt-1">
                      {req ? (
                        <span className="text-[13px] font-semibold text-ink-2">
                          Request pending
                        </span>
                      ) : (
                        <ActForm
                          action={requestJoinAction}
                          submit="Ask to join"
                          tone="brand"
                          follow={false}
                          onDone={(o) => onJoinDone(o, c.name)}
                          className="[&_button]:bg-[#f04423] [&_button]:text-white [&_button]:hover:bg-[#d83a1b] [&_button]:rounded-full [&_button]:px-5 [&_button]:py-2 [&_button]:text-[14px] [&_button]:font-semibold"
                        >
                          <input type="hidden" name="companyId" value={c.id} />
                        </ActForm>
                      )}

                      <button
                        type="button"
                        onClick={() => setShowManual((v) => !v)}
                        className="text-[13.5px] text-ink-2 underline hover:text-ink font-medium"
                      >
                        Not listed? Type its details
                      </button>
                    </div>

                    {(req || lastSentName === c.name) && (
                      <div className="rounded-[14px] bg-[#dcfce7] border border-[#bbf7d0] px-4 py-3 text-[13.5px] text-[#166534] font-medium leading-normal animate-in fade-in">
                        Request sent. You&apos;re on Pantara as yourself until {c.name} answers.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Manual details form when not listed */}
      {(showManual || (!query && activePending.length === 0)) && (
        <div className="rounded-[18px] bg-sunk/60 border border-line p-5 grid gap-4">
          <div className="grid gap-1">
            <h3 className="font-display font-[700] text-[15px] text-ink">
              Company details
            </h3>
            <p className="text-[13px] text-ink-2">
              If your company isn&apos;t on Pantara yet, type its details. We&apos;ll save them and link you once it joins, while you work as an individual meanwhile.
            </p>
          </div>

          <ActForm
            action={requestJoinAction}
            submit="Ask to join"
            tone="brand"
            follow={false}
            onDone={(o) => {
              if (o.ok) {
                const s = o.shows as { companyName?: string } | undefined;
                if (s?.companyName) {
                  setLastSentName(s.companyName);
                }
              }
            }}
            className="grid gap-3.5 [&_button]:bg-[#f04423] [&_button]:text-white [&_button]:hover:bg-[#d83a1b] [&_button]:rounded-full [&_button]:px-5 [&_button]:py-2 [&_button]:text-[14px] [&_button]:font-semibold"
          >
            <Field label="Company name">
              <Input
                name="companyName"
                required
                maxLength={120}
                placeholder="e.g. Dev Co"
                defaultValue={query}
              />
            </Field>
            <Field label="Website (optional)">
              <Input
                name="companyWebsite"
                type="url"
                maxLength={500}
                placeholder="https://dev.co"
              />
            </Field>
          </ActForm>
        </div>
      )}

      {/* Green banner for typed company request */}
      {lastSentName && !results.some((r) => r.name === lastSentName) && (
        <div className="rounded-[14px] bg-[#dcfce7] border border-[#bbf7d0] px-4 py-3 text-[13.5px] text-[#166534] font-medium leading-normal animate-in fade-in">
          Request sent. You&apos;re on Pantara as yourself until {lastSentName} answers.
        </div>
      )}

      {/* Active pending join requests list */}
      {activePending.length > 0 && (
        <div className="grid gap-2.5 pt-2">
          <h4 className="text-[11.5px] uppercase tracking-[0.08em] font-bold text-ink-3">
            Your pending requests
          </h4>
          <div className="grid gap-2">
            {activePending.map((r) => (
              <div
                key={r.id}
                className="rounded-[14px] bg-sunk p-4 flex items-center justify-between gap-3 flex-wrap border border-line"
              >
                <div className="grid min-w-0 text-[13.5px]">
                  <span className="font-semibold text-ink">{r.company_name}</span>
                  <span className="text-[12px] text-ink-3">
                    {r.company_handle ? `@${r.company_handle} · ` : ""}Waiting for response
                  </span>
                </div>
                <ActForm action={withdrawJoinRequestAction} submit="Withdraw" tone="line" follow={false} confirm="Withdraw this request?">
                  <input type="hidden" name="requestId" value={r.id} />
                </ActForm>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
