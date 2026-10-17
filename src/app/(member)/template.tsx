// Every members-only page, on every navigation (a template re-renders where a layout would not): a session cookie that no longer opens
// a session (ended from another device, expired, the password reset) goes to sign in and comes back, instead of a page deciding
// "Not found" for a viewer it cannot see (design/22 A19; SPEC §Signed out · 7). The pages in this group that are public stay open.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { isPublic, safePath, PATH_HEADER } from "@/core/public-routes";

export default async function MemberTemplate({ children }: { children: React.ReactNode }) {
  const asked = (await headers()).get(PATH_HEADER); // only on requests the proxy let through on a cookie
  if (asked && !(await viewer())) {
    const to = safePath(asked);
    if (!isPublic(to.split(/[?#]/)[0]!)) redirect(`/enter?to=${encodeURIComponent(to)}`);
  }
  return <>{children}</>;
}
