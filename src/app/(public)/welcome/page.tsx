// The front door (client 2026-12-01, Kirill: "a super smooth and clean 3D website, use the Pantara logo and animate it"; redrawn the same
// day after the user's look: "not clean at all", keep How it works, Trust and the questions, "the entire welcome page should be viewport
// scaling"). It opens on a film of the mark: the ink box, its four cells flying in to sit inside it, the zoom through its centre into the
// ink room where the promise is said, over molten filaments in its colours (Hero). Then how a job goes, one job told by the scroll in a
// pinned scene (HowItWorks); the Studio trying an example, typed and cut into jobs before the reader's eyes (Studio); the promise's two halves in type
// as wide as the window, sliding past (TwoSides); what Pantara AI makes, a deck fanning out (AiWork); a band of the work, run by the scroll
// (Marquee); four promises that stack (Trust);
// the places beside the market as an index with a card that follows the pointer (MoreThan); the questions (Faq); and the ink room again,
// opening to the whole window, with the foot in it (Finale, Footer).
// The page takes the whole window and every size scales with it (landing.css --u). The record section was taken out (the user,
// 2026-12-01). No prices (the user, 2026-12-01). The page scrolls through Lenis; every motion stands still for reduced motion. It has its own
// bar (Nav) in place of the frame's, no opening split (ui/SplitReveal: the film is its opening), and it is for whoever is not signed in: a
// member is sent Home.
import { OG_IMAGES } from "@/core/og";
import { env } from "@/core/env";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { nightOn } from "@/ui/theme";
import { LandingShell } from "@/modules/public/ui/landing/LandingShell";
import { Nav } from "@/modules/public/ui/landing/Nav";
import { Hero } from "@/modules/public/ui/landing/Hero";
import { HowItWorks } from "@/modules/public/ui/landing/HowItWorks";
import { Studio } from "@/modules/public/ui/landing/Studio";
import { Marquee } from "@/modules/public/ui/landing/Marquee";
import { TwoSides } from "@/modules/public/ui/landing/TwoSides";
import { AiWork } from "@/modules/public/ui/landing/AiWork";
import { Trust } from "@/modules/public/ui/landing/Trust";
import { MoreThan } from "@/modules/public/ui/landing/MoreThan";
import { Verticals } from "@/modules/public/ui/landing/Verticals";
import { Plans } from "@/modules/public/ui/landing/Plans";
import { Faq } from "@/modules/public/ui/landing/Faq";
import { Finale } from "@/modules/public/ui/landing/Finale";
import { Footer } from "@/modules/public/ui/landing/Footer";
import { FAQ } from "@/modules/public/ui/landing/faq-data";
import "@/modules/public/ui/landing/landing.css";

const LINE = "Ask anyone for anything. Say what you need in one sentence: Pantara AI turns it into priced jobs, does some of them itself, and holds the money until both sides say the work is done.";
export const metadata = {
  title: { absolute: "Pantara · Ask anyone for anything. Do anything for anyone." },
  description: LINE,
  alternates: { canonical: "/welcome" },
  openGraph: { images: OG_IMAGES, title: "Pantara · Ask anyone for anything", description: LINE, siteName: "Pantara", type: "website", url: "/welcome" },
  twitter: { card: "summary_large_image", title: "Pantara · Ask anyone for anything", description: LINE },
};

export default async function Welcome() {
  const actor = await viewer();
  if (actor) redirect("/"); // the front door is for whoever is not in yet; a member's door is Home (the user, 2026-12-01)
  const night = await nightOn();
  const site = env().APP_URL.replace(/\/$/, "");
  const ld = [
    { "@context": "https://schema.org", "@type": "Organization", name: "Pantara", url: site, logo: `${site}/icon.svg`, description: LINE },
    { "@context": "https://schema.org", "@type": "WebSite", name: "Pantara", url: site, potentialAction: { "@type": "SearchAction", target: `${site}/market?q={query}`, "query-input": "required name=query" } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  ];
  return (
    <LandingShell>
      {/* structured data: what Pantara is, its search, and the questions below (no script runs: it is data) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Nav night={night} />
      <div className="lp-page">
        <Hero />
        <div className="lp-flow">
          <HowItWorks />
          <Studio />
          <TwoSides />
          <AiWork />
          <Verticals />
          <Marquee />
          <Trust />
          <MoreThan />
          <Plans />
          <Faq />
        </div>
        <Finale><Footer /></Finale>
      </div>
    </LandingShell>
  );
}
