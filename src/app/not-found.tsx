// One Not found for every address, framed like the rest of the app, that says what was asked for and where to look instead (26 V-22). The
// mark stands over it with its green square knocked out of its slot (Kirill 2026-12-08); no explainer line under the heading.
import Link from "next/link";
import { headers } from "next/headers";
import { askedFor, URL_HEADER } from "@/core/public-routes";
import { PRoom, Label, Code } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { BrandMark } from "@/ui/brand/BrandMark";

export default async function NotFound() {
  const { what, key } = askedFor((await headers()).get(URL_HEADER) ?? "");
  const search = key ? `/search?q=${encodeURIComponent(key.replace(/^@/, ""))}` : "/search";
  return (
    <div className="max-w-[720px] mx-auto mt-6 md:mt-10" data-not-found="">
      <PRoom className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-x-8 md:items-center">
        <span className="md:row-span-3"><BrandMark moment="lost" size={72} /></span>
        <Label>Not found</Label>
        <h1 className="font-display font-[800] text-[26px] md:text-[32px] leading-[1.08] tracking-[-0.03em]">
          {key ? <>No {what} <Code>{key}</Code></> : what === "page" ? "There is nothing at this address" : `This ${what} is not here`}
        </h1>
        <div className="flex gap-3 flex-wrap items-center text-[13px] md:col-start-2">
          <ButtonLink href={what === "job" ? "/market" : search}>{what === "job" ? "Open the Market" : "Search Pantara"}</ButtonLink>
          {what === "job" && <Link href={search} className="underline">Search for it</Link>}
          <Link href="/" className="underline">Home</Link>
          <Link href="/help" className="underline">Help</Link>
        </div>
      </PRoom>
    </div>
  );
}
