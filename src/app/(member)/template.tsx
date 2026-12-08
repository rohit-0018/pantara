// Every members-only page, on every navigation (a template re-renders where a layout would not): a session cookie that no longer opens
// a session (ended from another device, expired, the password reset) goes to sign in and comes back, instead of a page deciding
// "Not found" for a viewer it cannot see (design/22 A19; SPEC §Signed out · 7). The pages in this group that are public stay open.
// A member who has not finished or skipped the questions after joining is sent to them.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { isPublic, safePath, PATH_HEADER } from "@/core/public-routes";
import { onboardedAt } from "@/modules/accounts/queries";
import { PageMotion } from "@/ui/PageMotion";

/** Pages a member still reaches with the questions after joining open: the wizard itself and the terms it may send them to. */
const BEFORE_START = ["/start", "/promises", "/verify"];

export default async function MemberTemplate({ children }: { children: React.ReactNode }) {
  const asked = (await headers()).get(PATH_HEADER); // only on requests the proxy let through on a cookie
  const actor = asked ? await viewer() : null;
  if (asked && !actor) {
    const to = safePath(asked);
    if (!isPublic(to.split(/[?#]/)[0]!)) redirect(`/enter?to=${encodeURIComponent(to)}`);
  }
  // the questions after joining stay open until they are finished or skipped: every other member page opens on them (Rohit 2026-10-24)
  const path = asked ? safePath(asked).split(/[?#]/)[0]! : null;
  if (actor && path && actor.verified && !actor.operator && !BEFORE_START.some((p) => path === p || path.startsWith(`${p}/`)) && !(await onboardedAt(actor.personId))) redirect("/start");
  // no rise of its own any more (Kirill's call 2026-11-26: "one consistent animation throughout"): moving between places is the split
  // (ui/SplitReveal), and a page inside the same place simply arrives; inside a page its sections and cards come in (ui/PageMotion,
  // the owner 2026-12-08: the client "hates when the page is absolutely static")
  return <PageMotion>{children}</PageMotion>;
}
