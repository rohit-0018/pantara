// "Continue with Google / Microsoft / LinkedIn" on /enter and /join: only the providers this host has keys for, each a plain link to
// /api/auth/<provider> (a redirect, so never next/link, which would prefetch it). The marks are the providers' own, drawn inline.
import { PROVIDER_LABEL, type ProviderId } from "@/core/ports/login";

function Mark({ id }: { id: ProviderId }) {
  if (id === "google") return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
  );
  if (id === "microsoft") return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 21 21"><rect x="1" y="1" width="9" height="9" fill="#F25022" /><rect x="11" y="1" width="9" height="9" fill="#7FBA00" /><rect x="1" y="11" width="9" height="9" fill="#00A4EF" /><rect x="11" y="11" width="9" height="9" fill="#FFB900" /></svg>
  );
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24"><rect width="24" height="24" rx="4" fill="#0A66C2" /><path fill="#fff" d="M7.1 9.5H4.6V19h2.5V9.5zM5.9 5.2a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9zM19.4 13.6c0-2.6-1.4-4.3-3.7-4.3-1.3 0-2.2.7-2.5 1.3V9.5h-2.4V19h2.5v-4.7c0-1.2.2-2.4 1.8-2.4 1.5 0 1.5 1.4 1.5 2.5V19h2.5l.3-5.4z" /></svg>
  );
}

export const providerLink = "flex items-center justify-center gap-2.5 rounded-full bg-surface border border-[#9b929f] px-4 py-2.5 text-[14px] font-semibold text-ink hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** The provider row, or nothing when the host offers none. `query` rides to the provider and back (to, member, invite). */
export function ProviderButtons({ providers, query, verb = "Continue" }: { providers: ProviderId[]; query?: Record<string, string | undefined>; verb?: string }) {
  if (!providers.length) return null;
  const qs = new URLSearchParams(Object.entries(query ?? {}).filter((e): e is [string, string] => !!e[1])).toString();
  return (
    <div className="grid gap-2.5">
      {providers.map((id) => (
        <a key={id} href={`/api/auth/${id}${qs ? `?${qs}` : ""}`} className={providerLink}><Mark id={id} />{verb} with {PROVIDER_LABEL[id]}</a>
      ))}
      <p className="flex items-center gap-3 text-[12.5px] text-ink-3 before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or with your email</p>
    </div>
  );
}

export { Mark as ProviderMark };
