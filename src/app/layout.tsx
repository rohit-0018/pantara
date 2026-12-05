import { OG_IMAGES } from "@/core/og";
import { Beacon } from "@/ui/Beacon";
import type { Metadata } from "next";
import { env } from "@/core/env";
import localFont from "next/font/local";
import "./globals.css";
import { viewer } from "@/core/session";
import { Shell, SkipLink, type Standing } from "@/ui/Shell"; // SkipLink: the first stop on every page (25 X-3)
import { MenuEscape } from "@/ui/MenuEscape"; // Escape shuts a details menu (25 X-8)
import { RouteProgress } from "@/ui/RouteProgress"; // a cue the moment a link is pressed (26 V-7)
import { SplitReveal } from "@/ui/SplitReveal";
import { stateReason } from "@/core/authz";
import { isDbDown } from "@/core/db/down";
import { DbDown, dbDownCode } from "@/ui/DbDown";
import { unreadCount, unreadByCompany } from "@/core/notify";
import { termsStatus, companiesOf } from "@/modules/accounts/queries";
import { workInHand } from "@/modules/jobs/rail-queries";
import { unreadMessages } from "@/modules/messages/queries";
import { fxRates } from "@/core/fx";
import { creditsLeft } from "@/modules/premium/queries";
import { FxProvider } from "@/ui/Approx";
import { cookies } from "next/headers";
import { stepsOf } from "@/modules/search/nav-queries";
import { lockedPlaces, NAV_COOKIE } from "@/modules/search/unlock";
import { nightOn } from "@/ui/theme";
import { railHidden, railPins } from "@/ui/rail";
import { NAV } from "@/ui/nav-places";
import { tourDue } from "@/modules/accounts/queries";
import { Tour } from "@/modules/accounts/ui/tour/Tour";
import { Toaster } from "@/ui/Toasts";

const inter = localFont({ src: "./fonts/Inter.woff2", variable: "--font-inter", display: "swap", weight: "100 900", fallback: ["ui-sans-serif", "system-ui", "sans-serif"] });
const archivo = localFont({ src: "./fonts/Archivo.woff2", variable: "--font-archivo", display: "swap", weight: "100 900", fallback: ["ui-sans-serif", "system-ui", "sans-serif"] });
const jbmono = localFont({ src: "./fonts/JetBrainsMono.woff2", variable: "--font-jbmono", display: "swap", weight: "100 800", fallback: ["ui-monospace", "monospace"] });

export const metadata: Metadata = {
  metadataBase: new URL(env().APP_URL), // absolute link-preview images on the host, not localhost (QA row 27)
  title: { default: "Pantara", template: "%s · Pantara" },
  description: "Ask for anything. Offer anything back. Money moves when you both say so.",
  verification: { google: "tNwnB_8Ef--P7LCzR7i-Ac2KE7-WrJpgEvMYWNzmDC0" }, // Search Console proof for Google sign-in verification (owner 2026-12-05)
  openGraph: { images: OG_IMAGES, siteName: "Pantara", type: "website", description: "Ask for anything. Offer anything back. Money moves when you both say so." }, // a page with none of its own still previews (P5-7)
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const night = await nightOn(); // one theme for every page, the viewer's own: the root leaves the server wearing it (ui/theme)
  const html = (inner: React.ReactNode) => (
    // suppressHydrationWarning: the switch (ui/ThemeSwitch) and some browser add-ons change the root's attributes in the browser
    <html lang="en" data-night={night ? "" : undefined} data-scroll-behavior="smooth" suppressHydrationWarning className={`${inter.variable} ${archivo.variable} ${jbmono.variable}`}>
      <body><SkipLink /><RouteProgress />{inner}<MenuEscape /><Toaster /><SplitReveal /></body>
    </html>
  );
  let frame: Awaited<ReturnType<typeof shellData>>;
  try {
    frame = await shellData();
  } catch (e) {
    // the session is read here first, so a database outage used to reach global-error with no words and no code (G.md D6)
    if (!isDbDown(e)) throw e;
    return html(<main id="main" tabIndex={-1} className="px-4 md:px-6 pb-16 outline-none"><DbDown code={await dbDownCode(e, "layout")} /></main>);
  }
  const { actor, unread, terms, companies, standing, work, inbox, rates, credits, locked } = frame;
  const rail = await railHidden(); // folded away by this viewer (ui/RailFrame): drawn that way from the first paint
  const pins = await railPins(); // the places this viewer pinned to the rail or took off it (Everywhere you can get to)
  const tour = actor ? { auto: await tourDue(actor.personId).catch(() => false), /* an offer of the tour never costs the page: a failed read just does not offer it */ places: actor.companyId ? NAV.map((p) => p.href) : ["/", "/market"] } : null; // the tour for a new member (accounts/ui/tour)
  // every figure below says about what it is in the member's currency, when it is in another (Settings, "Currency")
  return html(<FxProvider to={actor?.settings.currency ?? "GBP"} rates={actor ? rates : {}}><Shell actor={actor} night={night} railHidden={rail} pins={pins} unread={unread} termsDue={terms} companies={companies} standing={standing} credits={credits} badges={{ "/work": work, "/inbox": inbox }} locked={locked}><Beacon />{tour && <Tour places={tour.places} auto={tour.auto} inCompany={!!actor?.companyId} />}{children}</Shell></FxProvider>);
}

/** Everything the frame reads for the viewer, in one place so a database outage is caught once. */
async function shellData() {
  const actor = await viewer();
  // one round of reads after the session, not five in a row (25 F-12); the rail's badges are work in hand and unread messages, for the company acted as
  const [unread, work, inbox, terms, all, rates, credits, steps, jar] = await Promise.all([
    actor ? unreadCount(actor.personId) : 0,
    actor?.companyId ? workInHand(actor.companyId) : 0,
    actor?.companyId ? unreadMessages(actor.companyId, actor.personId) : 0,
    actor ? termsStatus(actor.personId).then((t) => t.mustReaccept) : false,
    actor ? companiesOf(actor.personId) : [],
    actor ? fxRates() : {},
    actor?.companyId ? creditsLeft(actor.companyId) : null, // the rail's ring above You, as the prototype keeps it
    actor?.companyId ? stepsOf(actor.companyId) : null, // what the company has done: the places that open one after another (search/unlock)
    cookies(),
  ]);
  const live = all.filter((c) => c.state === "active" || c.state === "restricted"); // the bar's switcher
  // each other company's unread notices and messages, said in the switcher: acting as one, the other's news showed nowhere but /notifications (27 P-7)
  const others = actor ? live.filter((c) => c.id !== actor.companyId) : [];
  const [byCo, msgs] = others.length ? await Promise.all([unreadByCompany(actor!.personId), Promise.all(others.map((c) => unreadMessages(c.id, actor!.personId)))]) : [{} as Record<string, number>, [] as number[]];
  const companies = live.map((c) => { const i = others.indexOf(c); return i < 0 ? c : { ...c, unread: byCo[c.id] ?? 0, messages: msgs[i] ?? 0 }; });
  // a restricted company is acted as and carries its reason; a suspended or removed one detaches the session, so it is found by membership
  const off = actor && !actor.companyId && !actor.operator ? all.find((c) => c.state === "suspended" || c.state === "removed") : undefined;
  const standing: Standing | null = actor?.companyId && actor.companyState === "restricted" ? { name: actor.companyName ?? "Your company", state: "restricted", reason: stateReason(actor) }
    : off ? { name: off.name, state: off.state, reason: stateReason({ companyStateReason: off.state_reason }) } : null;
  // a new company's places open one after another; something waiting (a badge) always opens its place, and this device may show all
  const locked = lockedPlaces(steps, { showAll: jar.get(NAV_COOKIE)?.value === "all", operator: !!actor?.operator, badges: { "/work": work, "/inbox": inbox } });
  return { actor, unread, terms, companies, standing, work, inbox, rates, credits, locked };
}
