// One Not found for every address, framed like the rest of the app, that says what was asked for and where to look instead (26 V-22).
import Link from "next/link";
import { headers } from "next/headers";
import { askedFor, URL_HEADER } from "@/core/public-routes";
import { PRoom, Label, Code } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";

export default async function NotFound() {
  const { what, key } = askedFor((await headers()).get(URL_HEADER) ?? "");
  const search = key ? `/search?q=${encodeURIComponent(key.replace(/^@/, ""))}` : "/search";
  return (
    <div className="max-w-[720px] mx-auto mt-6 md:mt-10" data-not-found="">
      <PRoom className="grid gap-4">
        <Label>Not found</Label>
        <h1 className="font-display font-[800] text-[26px] md:text-[32px] leading-[1.08] tracking-[-0.03em]">
          {key ? <>No {what} <Code>{key}</Code></> : what === "page" ? "There is nothing at this address" : `This ${what} is not here`}
        </h1>
        <p className="text-[14px] text-ink-2 max-w-[56ch]">
          {what === "page" ? "The address may be mistyped or old." : `The link may be old or mistyped, or the ${what.split(" ")[0]} may be one you cannot see.`}
        </p>
        <div className="flex gap-3 flex-wrap items-center text-[13px]">
          <ButtonLink href={what === "job" ? "/market" : search}>{what === "job" ? "Open the Market" : "Search Pantara"}</ButtonLink>
          {what === "job" && <Link href={search} className="underline">Search for it</Link>}
          <Link href="/" className="underline">Home</Link>
          <Link href="/help" className="underline">Help</Link>
        </div>
      </PRoom>
    </div>
  );
}
