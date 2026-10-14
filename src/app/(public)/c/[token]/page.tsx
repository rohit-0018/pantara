import Link from "next/link";
import { notFound } from "next/navigation";
import { credentialByToken } from "@/modules/records/queries";
import { Room, Display, Lead, Meta, Pill } from "@/ui/prim";

export const metadata = { title: "Credential" };

// Checkable by somebody with no account (SPEC §A company record · 8, U4). The facts are read live from the record at the moment of checking.
export default async function Credential({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) notFound();
  const c = await credentialByToken(token);
  if (!c) notFound();
  const f = c.facts;
  return (
    <div className="grid gap-5 pt-2 max-w-[640px] mx-auto">
      <Room tone={c.status === "valid" ? "paper" : "soft"}>
        <Meta>Pantara credential · <Pill>{c.status}</Pill></Meta>
        <Display className="mt-1">{c.name}</Display>
        <Lead className="mt-2">Issued {new Date(c.issuedAt).toLocaleDateString("en-GB")}{c.expiresAt && <> · valid until {new Date(c.expiresAt).toLocaleDateString("en-GB")}</>} · checked just now against the live record.</Lead>
        {c.status !== "valid" && <p className="mt-4 text-[14px] font-semibold">This credential is {c.status.replace("-", " ")}. Treat its facts as unverified.</p>}
        <dl className="mt-5 grid gap-2 text-[14px]">
          {"score" in f && <div><dt className="text-ink-3 text-[12px] uppercase tracking-wide">Score</dt><dd className="font-display font-[800] text-[32px]">{f.score}</dd></div>}
          {"deliveries" in f && <div><dt className="text-ink-3 text-[12px] uppercase tracking-wide">Confirmed deliveries</dt><dd>{f.deliveries}</dd></div>}
          {"fields" in f && <div><dt className="text-ink-3 text-[12px] uppercase tracking-wide">Fields worked</dt><dd>{f.fields?.join(", ") || "none recorded"}</dd></div>}
          {"licences" in f && <div><dt className="text-ink-3 text-[12px] uppercase tracking-wide">Confirmed licences</dt><dd>{f.licences?.join(", ") || "none confirmed"}</dd></div>}
          {"entityCheckPassed" in f && <div><dt className="text-ink-3 text-[12px] uppercase tracking-wide">Entity check</dt><dd>{f.entityCheckPassed ? "passed" : "not passed"}</dd></div>}
        </dl>
        <p className="mt-5 text-[12.5px] text-ink-3">Every figure here is computed by the platform from confirmed work and checks; the company cannot edit it. <Link className="underline" href={`/record/${c.handle}`}>Open the public record</Link>.</p>
      </Room>
    </div>
  );
}
