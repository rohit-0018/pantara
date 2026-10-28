// Puts the night theme on the document root for as long as its page is open (hamilton/uiexperiment): the rail, the bar and the
// ground all read the same remapped tokens, so the whole viewport goes dark, not one framed card. The inline script lands the
// class before first paint on a full load, carrying the request's own CSP nonce (src/proxy.ts); the client toggle covers a
// navigation in, and takes the class off on the way out.
import { headers } from "next/headers";
import { NightToggle } from "./NightToggle";

export async function NightRoom() {
  const csp = (await headers()).get("content-security-policy") ?? "";
  const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
  return (
    <>
      {/* a data attribute, not a class: React owns the html element's className and would flag the mismatch on hydration */}
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: `document.documentElement.setAttribute("data-night","")` }} />
      <NightToggle />
    </>
  );
}
