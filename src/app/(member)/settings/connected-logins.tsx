// Settings → Security: the providers that sign this person in, each connected or not, and what a sign-in with them came back with.
import { fmtDate } from "@/core/when";
import { PROVIDER_LABEL, type ProviderId } from "@/core/ports/login";
import { ActForm } from "@/ui/ActForm";
import { disconnectLoginAction } from "@/app/_actions/settings";
import { ProviderMark, providerLink } from "@/modules/accounts/ui/ProviderButtons";
import { LoginNote } from "@/modules/accounts/ui/LoginNote";
import type { loginLinksOf } from "@/modules/accounts/queries";

type Link = Awaited<ReturnType<typeof loginLinksOf>>[number];
type Fmt = { timezone: string; dateFormat: string };

export function ConnectedLogins({ offered, links, hasPassword, note, fmt }: { offered: ProviderId[]; links: Link[]; hasPassword: boolean; note: { tone: "ok" | "no"; says: string } | null; fmt: Fmt }) {
  // a provider the host no longer offers still shows while it is connected, so it can be disconnected
  const shown = [...new Set<ProviderId>([...offered, ...links.map((l) => l.provider as ProviderId)])];
  if (!shown.length) return null;
  return (
    <div className="grid gap-3">
      <div>
        <h3 className="font-semibold text-[15px]">Connected logins</h3>
        <p className="text-[13px] text-ink-2">Sign in with one click. A connected login replaces the password, never the second factor.</p>
      </div>
      <LoginNote note={note} />
      <ul className="grid gap-2">
        {shown.map((id) => {
          const l = links.find((x) => x.provider === id);
          return (
            <li key={id} className="rounded-[14px] bg-sunk px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 text-[13.5px] min-w-0">
                <ProviderMark id={id} />
                <div className="min-w-0">
                  <div className="font-semibold">{PROVIDER_LABEL[id]}</div>
                  <div className="text-ink-3 text-[12px] break-all">{l ? `${l.email ?? "Connected"} · since ${fmtDate(l.created_at, fmt)}${l.last_used_at ? ` · last used ${fmtDate(l.last_used_at, fmt)}` : ""}` : "Not connected"}</div>
                </div>
              </div>
              {l
                ? <ActForm action={disconnectLoginAction} submit="Disconnect" tone="line"
                    confirm={`Press again to disconnect ${PROVIDER_LABEL[id]}: it stops signing you in.`}><input type="hidden" name="provider" value={id} /></ActForm>
                : offered.includes(id) && <a href={`/api/auth/${id}?intent=link`} className={providerLink}>Connect</a>}
            </li>
          );
        })}
      </ul>
      {!hasPassword && <p className="text-[12.5px] text-ink-2">Your account has no password. To set one, use <a href="/forgot" className="underline font-semibold">Forgotten your password?</a>: a code goes to your address. Setting it signs every device out.</p>}
    </div>
  );
}
