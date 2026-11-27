// A post's words on the Wire, as X sets them: 15px plain text with its #topics and @handles in the link colour, a long post folded
// under "Show more", and on the post's own page the words larger with a short first sentence as the page's heading.
import Link from "next/link";

export const PARA = "text-[15px] leading-5 text-ink whitespace-pre-wrap break-words";

/** A long post on the list: the first paragraph, and the rest folded under it (pantara1 · "The rest of it"). */
export function foldBody(body: string): { head: string; rest: string | null } {
  const t = body.trim();
  if (t.length <= 320) return { head: t, rest: null };
  const paras = t.split(/\n\s*\n/);
  let head = paras[0]!;
  let rest = paras.slice(1).join("\n\n");
  if (head.length > 320) { const cut = head.lastIndexOf(" ", 280); const at = cut > 120 ? cut : 280; rest = `${head.slice(at).trim()}${rest ? `\n\n${rest}` : ""}`; head = `${head.slice(0, at).trim()}…`; }
  return rest.trim() ? { head, rest: rest.trim() } : { head: t, rest: null };
}

// a #topic as the composer takes one (feed schema), an @handle as a record has one (accounts schema): both open where they point
const TOKEN = /(^|[\s(])(#[a-z0-9-]{2,40}|@[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9]))(?![a-z0-9-])/gi;

/** A post's words with its #topics and @handles in the link colour; nothing else in them is turned into a link. */
export function Rich({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of text.matchAll(TOKEN)) {
    const start = (m.index ?? 0) + m[1]!.length;
    const tok = m[2]!;
    if (start > at) out.push(text.slice(at, start));
    const word = tok.slice(1).toLowerCase();
    out.push(<Link key={start} href={tok[0] === "#" ? `/wire?topic=${word}` : `/record/${word}`} className="text-brand-ink hover:underline">{tok}</Link>);
    at = start + tok.length;
  }
  if (at < text.length) out.push(text.slice(at));
  return <>{out}</>;
}

/** A post's words as its page's heading, in the post's own larger type: a short first sentence is the heading and the rest runs on
 *  after it in the same paragraph, so nothing is said twice and the post still reads as one. */
export function Headline({ body }: { body: string | null }) {
  const read = "mt-3 text-[17px] leading-6 text-ink whitespace-pre-wrap [overflow-wrap:anywhere]";
  if (body === null) return <h1 className={`${read} text-ink-3 italic`}>This post was removed.</h1>;
  const t = body.trim();
  // only a short first sentence is the heading; a long one read as a wall of headline (26 V-23)
  const m = /^([\s\S]{1,90}?[.!?])(\s+[\s\S]*)?$/.exec(t);
  if (!m && t.length > 90) return <div className={read}><h1 className="sr-only">A post on the Wire</h1><Rich text={t} /></div>;
  const rest = m?.[2]; // with its leading space or blank line, so the paragraph reads as it was written
  return <div className={read}><h1 className="inline"><Rich text={m ? m[1]! : t} /></h1>{rest && <Rich text={rest} />}</div>;
}

/** The first paragraph of a long post, the rest under "Show more" in the link colour. */
export function Folded({ body }: { body: string }) {
  const { head, rest } = foldBody(body);
  if (!rest) return <p className={PARA}><Rich text={body} /></p>;
  return (
    <div>
      <p className={PARA}><Rich text={head} /></p>
      <details className="group [&>summary::-webkit-details-marker]:hidden">
        <summary className="cursor-pointer list-none inline-block text-[15px] leading-5 text-brand-ink hover:underline"><span className="group-open:hidden">Show more</span><span className="hidden group-open:inline">Show less</span></summary>
        <p className={`${PARA} mt-1`}><Rich text={rest} /></p>
      </details>
    </div>
  );
}
