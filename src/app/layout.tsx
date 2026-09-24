import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { stale } from "@/lib/db/session";
import localFont from "next/font/local";
import "./globals.css";
import { Rail } from "@/components/Rail";
import { MotionRoot } from "@/components/MotionRoot";
import { BellFeed } from "@/components/BellFeed";
import { bellState } from "@/components/Bell";
import { Who } from "@/components/Who";
import { viewer } from "@/lib/db/session";
import { readNotices } from "@/server/acts/readNotices";
import { headers } from "next/headers";
import { PATH_HEADER } from "@/middleware";

/* ⚑ a layout cannot read `searchParams`; the middleware already puts the PATH on
   a header for `J5`'s sake, and the throw switch rides the same channel. */
async function searchParamsOfRequest(): Promise<string | null> {
  const h = await headers();
  return h.get(PATH_HEADER)?.includes("/throw-probe") && h.get("x-pantara-throw") === "root" ? "root" : null;
}

/* ⛔ THE FONTS ARE SELF-HOSTED, AND THIS IS NOT A PREFERENCE.

   An agent walking every route found the thing that had been quietly distorting
   every judgement in this project: `next/font/google` COULD NOT REACH
   fonts.googleapis.com from the build, so Archivo — the display face, every
   heading in the product and the monumental word on the landing page — had
   never once downloaded. Next generated a metric-matched "Archivo Fallback"
   from the system stack, so the layout was right and the letterforms were not,
   and nothing in the console said so on the page.

   dev.log: "Failed to download Archivo from Google Fonts. Using a fallback font
   instead." Every screenshot read this session was reading a substitute face.

   Self-hosted, it cannot happen again: the files are in the repo, they are
   served from this origin, and a missing one is a build error rather than a
   silent substitution. The fallback stacks are kept underneath anyway. */
const inter = localFont({
  src: "./fonts/Inter.woff2",
  variable: "--font-inter", display: "swap", weight: "100 900",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

/* The display face. Variable width lets headlines compress to billboard
   proportions — the signature trait of the primary reference. */
const archivo = localFont({
  src: "./fonts/Archivo.woff2",
  variable: "--font-archivo", display: "swap", weight: "100 900",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

const jbmono = localFont({
  src: "./fonts/JetBrainsMono.woff2",
  variable: "--font-jbmono", display: "swap", weight: "100 800",
  fallback: ["ui-monospace", "SFMono-Regular", "monospace"],
});

/* ⛔ ROUND 32 · P5 · AND A FORWARDED LINK LOOKS LIKE PANTARA BEFORE IT IS
   OPENED. *Driven: `openGraph` and `twitter:` appeared ZERO times in `src/`, and
   there was no `opengraph-image` anywhere in the route tree.* **His own ruling
   rests on this: a thousand beta members on a FORWARDABLE invite link —
   `/onboarding?i=<code>` — and `invites/page.tsx` says "a link forwarded to a
   thousand people is forwarded again by some of them". Today that link previews
   as the word `Pantara` and nothing else, on whatever platform it lands in.**
   ⚑ **Every page's own `metadata` overrides the title and description field by
   field; what is declared HERE is the shape every preview inherits** — so a
   page that names itself gets a preview that names it, with no second table. */
export const metadata: Metadata = {
  title: "Pantara",
  description: "State what you want. Take what you can do. Get it confirmed by the other party.",
  applicationName: "Pantara",
  openGraph: {
    type: "website",
    siteName: "Pantara",
    title: "Pantara",
    description: "State what you want. Take what you can do. Get it confirmed by the other party.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pantara",
    description: "State what you want. Take what you can do. Get it confirmed by the other party.",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  /* ⛔ ROUND 25 · J5 · A COOKIE WITH NO ROW IS NOT A SESSION, AND THIS IS THE
     ONLY PLACE EVERY PRIVATE PAGE SHARES. *The middleware checks the cookie and
     not the row on purpose — it runs on the edge and the spine reads `node:fs`
     — and `npm run out` found what that leaves behind the moment something
     deletes a row: a COPY of the token still served a private page.*
     ⛔ **AND IT ONLY REDIRECTS — IT DOES NOT CLEAR THE COOKIE, BECAUSE A LAYOUT
     MAY NOT.** *Driven: `cookies().delete()` here answers **500 · "This page
     couldn't load"** — Next allows a cookie to be written only from a Server
     Action or a Route Handler.* **A dead cookie is harmless: `/welcome` is
     public so there is no loop, and signing in again replaces it.** */
  if (await stale()) redirect("/welcome");
  /* ⛔ ROUND 28 · L5 · THE BELL'S READ HAPPENS HERE AND NOWHERE ELSE.
     *`Shell` is synchronous and all forty routes mount it, so an async bell
     inside it is a streaming boundary in every header in the product — driven:
     rule 7 red on whichever route was compiling, and on fifteen of them once it
     was wrapped in `Suspense`.* **This layout is already async and already owns
     the chrome that must not remount, which is exactly round 15's ruling about
     the rail.** `components/Bell.tsx` carries the finding. */
  /* ⛔ ROUND 30 · M2 · THE ONLY WAY TO REACH `global-error.tsx`. *A throw in a
     PAGE is caught by `error.tsx` one level down; only a throw in the ROOT
     LAYOUT gets past it.* ⚑ **Gated on a query the product never sets, so it is
     unreachable in use and drivable in a gate** — and it sits above the first
     `await` so nothing is half-done when it fires. */
  if ((await searchParamsOfRequest()) === "root") throw new Error("a deliberate throw in the root layout, so the global boundary can be driven");
  const bell = await bellState();
  /* ⛔ ROUND 32 · P2 · AND WHO IS LOOKING, READ ONCE, HERE. *The topbar's
     `MobileNav` and `PaletteHandle` both need it and `Shell` is synchronous on
     purpose (`L5`). This layout is already async and already wraps the tree in
     one provider; a second boolean costs nothing and keeps `Shell` untouched.* */
  const signedIn = !!(await viewer());
  return (
    <html lang="en" className={`${inter.variable} ${archivo.variable} ${jbmono.variable}`}>
      {/* ⛔ ROUND 15 · §M1 · THE RAIL LIVES HERE NOW, NOT IN EVERY PAGE.
          A route-level `loading.tsx` replaces the PAGE — so while `Shell` was
          rendered by all 32 pages, every navigation tore the chrome down with
          it. On the nine dynamic segments, which have no `loading.tsx` of their
          own, the root boundary caught them and the rail vanished completely.
          It is a layout child now and React never unmounts it.

          ⛔ The breadcrumb deliberately did NOT come up with it: nine titles and
          twelve subs are computed from the page's own data, and a layout renders
          before the page and does not share its fetch. `components/Rail.tsx`
          carries the count. */}
      <body>
        <MotionRoot>
          <Who signedIn={signedIn}>
          <BellFeed value={bell} mark={readNotices}>
          <div className="shell" style={{ minHeight: "100dvh", display: "grid", gridTemplateColumns: "var(--rail) minmax(0,1fr)" }}>
            <Rail />
            {children}
          </div>
          </BellFeed>
          </Who>
        </MotionRoot>
      </body>
    </html>
  );
}
