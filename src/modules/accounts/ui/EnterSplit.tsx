// Signing in as a split screen (the user, 2026-12-01: "you can pretty much do something like FX Cloning", "but using the existing
// Pantara UI"): on the left the way in alone on the paper, Pantara's name and the way back to the site above it, a switch between signing
// in and joining, the heading, the form and the other doors, the house's own pages at the foot; on the right, on a wide screen, the ink
// room holding the mark in three dimensions, turning to face the pointer (./MarkFollow; the user, 2026-12-01: "just post some Pantara
// logo"), with Pantara AI's name under it ("also some branding, Pantara AI"), and pieces of Pantara floating round it (2026-12-03). The
// frame's own bar gives way to it on this page (entry.css). The form and its words are the page's own, passed in.
// 2026-12-04 (the client via the owner: "it's still light blue and not a clean 3D model, it's meant to be black", "think of something
// creative on the right hand side", "the floating pieces are the same for sign in and account creation"): the mark in its own black ink,
// its four squares landing on it as the room opens; then what has waited for you since you were last here is dealt out round it, under
// the line that says so.
import Link from "next/link";
import { Mark } from "@/ui/Mark";
import { Icon } from "@/ui/icons";
import { ThemeSwitch } from "@/ui/ThemeSwitch";
import { MarkFollow } from "./MarkFollow";
import { PitchFloaters } from "./JoinStage";
import "./entry.css";

export function EnterSplit({ night, title, lead, joinHref, children, foot }: {
  night: boolean; title: string; lead?: React.ReactNode; /** Create account, carrying where the visitor was going */ joinHref: string;
  children: React.ReactNode; foot?: React.ReactNode;
}) {
  return (
    <div className="en-split">
      <div className="en-side">
        <div className="flex items-center justify-between gap-4">
          <Link href="/welcome" className="mark-loop inline-flex items-center gap-2.5 font-display font-[800] text-[18px] tracking-[-0.03em] text-ink"><Mark size={30} />Pantara</Link>
          <div className="flex items-center gap-3">
            <Link href="/welcome" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink"><Icon name="chevron" size={14} className="rotate-180" />Back to the site</Link>
            <ThemeSwitch night={night} />
          </div>
        </div>
        <div className="grid content-center py-10">
          <section className="entry en-in w-full max-w-[420px] mx-auto grid gap-6">
            <nav aria-label="Sign in or join" className="en-tabs">
              <span aria-current="page">Sign in</span>
              <Link href={joinHref}>Create account</Link>
            </nav>
            <header className="grid gap-2.5">
              <h1 className="font-display font-[800] text-[38px] md:text-[44px] tracking-[-0.04em] leading-[0.98] text-ink">{title}</h1>
              {lead && <p className="text-[15px] leading-[1.55] text-ink-2 max-w-[44ch]">{lead}</p>}
            </header>
            {children}
            {foot && <div className="grid gap-2 justify-items-start text-[13.5px] text-ink-2">{foot}</div>}
          </section>
        </div>
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-ink-3">
          <Link href="/help" className="hover:text-ink">Help</Link>
          <Link href="/promises" className="hover:text-ink">Terms</Link>
          <span>© {new Date().getFullYear()} Pantara</span>
        </p>
      </div>
      <div aria-hidden className="en-pitch">
        <PitchFloaters />
        <div className="grid justify-items-center text-center">
          <MarkFollow tone="ink" assemble />
          <b className="en-brand -mt-4 font-display font-[800] text-[clamp(40px,3.6vw,56px)] tracking-[-0.045em] leading-none text-oink">Pantara <span className="text-brand">AI</span></b>
          <span className="en-away mt-4 text-[14px] font-semibold text-oink-2">While you were away</span>
        </div>
      </div>
    </div>
  );
}
