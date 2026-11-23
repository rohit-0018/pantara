import { OG_IMAGES } from "@/core/og";
import { fmtDate } from "@/core/when";
import Link from "next/link";
import { notFound } from "next/navigation";
import { credentialByToken } from "@/modules/records/queries";
import { credentialLines, CREDENTIAL_FOOT } from "@/modules/records/credential-lines";
import "./credential.css";
import { Room, Display, Lead, Meta, Pill } from "@/ui/prim";

/** The credential's own title for a shared link (P5-7): whose it is and whether it holds, read live like the page; never indexed, the token is the key. */
export async function generateMetadata({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const c = /^[A-Za-z0-9_-]{10,64}$/.test(token) ? await credentialByToken(token) : null;
  if (!c) return { title: "Credential", robots: { index: false } };
  const title = `${c.name} · ${c.status === "valid" ? "verified credential" : `credential ${c.status.replace("-", " ")}`}`;
  const description = `A Pantara credential for ${c.name}, checked against the live record each time it is opened.`;
  return { title, description, robots: { index: false }, openGraph: { images: OG_IMAGES, title, description, siteName: "Pantara", type: "website" } };
}

// Checkable by somebody with no account (SPEC §A company record · 8, U4). The facts are read live from the record at the moment of checking.
export default async function Credential({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) notFound();
  const c = await credentialByToken(token);
  if (!c) notFound();
  return (
    <div className="grid gap-5 pt-2 max-w-[640px] mx-auto">
      <Room tone={c.status === "valid" ? "paper" : "soft"} className={c.status === "valid" ? "cred-room is-valid" : "cred-room"}>
        <Meta>Pantara credential · <Pill>{c.status === "valid" ? "valid" : c.status.replace("-", " ")}</Pill></Meta>
        <Display className="mt-2">{c.name}</Display>
        <Lead className="mt-3">Issued {fmtDate(c.issuedAt)}{c.expiresAt && <> · valid until {fmtDate(c.expiresAt)}</>} · checked just now against the live record.</Lead>
        {c.status !== "valid" && <p className="mt-4 text-[14px] font-semibold">This credential is {c.status.replace("-", " ")}, so its facts are no longer shown here.</p>}
        {/* each fact its own card with the figure at one size, and air before the footer (26 V-35) */}
        <dl className="mt-6 grid sm:grid-cols-2 gap-3 text-[14px]">
          {credentialLines(c).map((l) => (
            <div key={l.label} className="cred-fact rounded-[16px] bg-sunk px-4 py-3.5 grid gap-1 content-start">
              <dt className="text-ink-3 text-[11.5px] uppercase tracking-[0.08em] font-semibold">{l.label}</dt>
              <dd className={/^\d/.test(String(l.value)) ? "font-display font-[800] text-[26px] leading-none" : "font-semibold text-[15px]"}>{l.value}</dd>
              <dd className="text-[12.5px] text-ink-2">{l.source}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-7 pt-4 border-t border-line text-[12.5px] text-ink-3">{CREDENTIAL_FOOT} <Link className="underline" href={`/record/${c.handle}`}>Open the public record</Link>.</p>
        <p className="mt-3 text-[13px]"><a className="font-semibold underline" href={`/c/${token}/file`} download>Download as a file (PDF)</a> <span className="text-ink-3">· it names this link, which checks it</span></p>
      </Room>
    </div>
  );
}
