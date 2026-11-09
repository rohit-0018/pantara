// Puts the night theme on the document root for as long as its page is open (hamilton/uiexperiment): the rail, the bar and the
// ground all read the same remapped tokens, so the whole viewport goes dark, not one framed card. The inline script lands the
// class before first paint on a full load, carrying the request's own CSP nonce (src/proxy.ts); the client toggle covers a
// navigation in, and takes the class off on the way out. A member who chose the light theme (ThemeSwitch) is left in it.
import { cookies, headers } from "next/headers";
import { NightToggle, ThemeSwitch } from "./NightToggle";
import { NIGHT_COOKIE } from "./night-cookie";

/** Whether this member wears the night theme: yes unless they switched to the light one (ThemeSwitch). */
export async function nightOn() { return (await cookies()).get(NIGHT_COOKIE)?.value !== "off"; }

export async function NightRoom() {
  // every night room offers the switch, in the top bar at its left (ui/Shell #theme-slot)
  if (!(await nightOn())) return <><NightToggle on={false} /><ThemeSwitch night={false} slot="theme-slot" /></>; // the light theme, chosen: the page wears the house tokens
  const csp = (await headers()).get("content-security-policy") ?? "";
  const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
  return (
    <>
      {/* a data attribute, not a class: React owns the html element's className and would flag the mismatch on hydration */}
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: `document.documentElement.setAttribute("data-night","")` }} />
      <NightToggle />
      <ThemeSwitch night slot="theme-slot" />
    </>
  );
}
