// Other AI tools (Checklist Part 5 item 75): the company's keys, made and revoked by an owner, and how a tool uses one to send work to
// Pantara and fetch the finished work with its receipt.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { env } from "@/core/env";
import { fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { WhyNot } from "@/ui/WhyNot";
import { ActForm } from "@/ui/ActForm";
import { keysOf } from "@/modules/api/queries";
import { NewKey } from "@/modules/api/ui/NewKey";
import { createKeyAction, revokeKeyAction } from "@/app/_actions/outcomes";

export const metadata = { title: "Other AI tools" };

export default async function ApiKeys() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/settings/api");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Other AI tools" />;
  const gate = allowed(actor, "company.api", null);
  const keys = gate.ok ? await keysOf(actor.companyId) : [];
  const base = `${env().APP_URL.replace(/\/$/, "")}/api/v1`;
  return (
    <div className="grid gap-5 pt-2 max-w-[760px]">
      <Link href="/settings" className="text-[13px] text-ink-2 hover:underline justify-self-start">← Settings</Link>
      <header className="grid gap-2.5">
        <h1 className="font-display font-[800] text-[28px] leading-[1.05] tracking-[-0.03em] text-ink">Other AI tools</h1>
        <p className="text-[13.5px] text-ink-2">Let an assistant such as Claude or ChatGPT, or your own tool, send work to Pantara for {actor.companyName ?? "your company"} and get the finished work back with its receipt. It can think; Pantara hires, holds the money and checks the work.</p>
      </header>
      {!gate.ok ? <WhyNot why={gate.why} /> : (
        <>
          <section aria-label="Make a key" className="grid gap-2 rounded-[16px] border border-line bg-surface p-4"><h2 className="text-[15px] font-semibold">Make a key</h2><NewKey action={createKeyAction} /></section>
          <section aria-label="Keys" className="grid gap-2">
            <h2 className="text-[15px] font-semibold">Keys</h2>
            {keys.length === 0 ? <p className="text-[13px] text-ink-2">No keys yet.</p> : (
              <ul className="grid gap-2">
                {keys.map((k) => (
                  <li key={k.id} className="flex items-center justify-between gap-3 flex-wrap rounded-[14px] border border-line bg-surface px-4 py-3">
                    <span className="grid gap-0.5 min-w-0 text-[13px]">
                      <span className="font-semibold">{k.name} <span className="font-normal text-ink-3">· {k.prefix}…</span></span>
                      <span className="text-ink-3">{k.revokedAt ? `Revoked ${fmtDate(k.revokedAt, actor.settings)}` : `${k.mayPost ? "Posts to the Market at once" : "Work waits as a draft for you"} · made ${fmtDate(k.createdAt, actor.settings)}${k.by ? ` by ${k.by}` : ""} · ${k.lastUsedAt ? `last used ${fmtDate(k.lastUsedAt, actor.settings)}` : "never used"} · ${k.sent} sent`}</span>
                    </span>
                    {!k.revokedAt && <ActForm action={revokeKeyAction} submit="Revoke" tone="line" follow={false} className="[&>div]:mt-0" confirm={`Revoke the key for ${k.name}? It stops working at once.`}><input type="hidden" name="keyId" value={k.id} /></ActForm>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      <section aria-label="How a tool uses it" className="grid gap-2 rounded-[16px] border border-line bg-surface p-4 text-[13px]">
        <h2 className="text-[15px] font-semibold">How a tool uses it</h2>
        <p className="text-ink-2">Give the tool the key and this address. It reads what it can do at <code className="[overflow-wrap:anywhere]">{base}</code>, a description an MCP client or a model with tools can use as it stands.</p>
        <ul className="grid gap-1 text-ink-2 list-disc pl-5">
          <li><code>POST {base}/work</code>: send a piece of work (what is wanted, its field, a price, the currency and what done means).</li>
          <li><code>GET {base}/work/&#123;id&#125;</code>: where it stands, what was delivered and, once finished, its receipt.</li>
          <li>The key goes in the header <code>Authorization: Bearer …</code>. 600 requests an hour; 60 pieces of work an hour.</li>
        </ul>
        <p className="text-ink-3">A key acts as you, for this company only, while you are its owner. It never moves money: you fund each job here, and every rule of posting still holds.</p>
      </section>
    </div>
  );
}
