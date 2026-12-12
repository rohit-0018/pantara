// What a piece learned from the business's earlier corrections (client call 2026-12-07: learning from people's corrections): the changes
// it asked for on earlier pieces of this kind, which Pantara AI applied from the start. Said under the piece, folded, in the business's own
// words; nothing when it learned from none. Turning the Studio's memory off (Settings → Privacy) stops it.
export function Learned({ asks }: { asks: string[] }) {
  if (!asks.length) return null;
  return (
    <details className="group rounded-[14px] border border-line bg-surface px-4 py-2.5 text-[12.5px] text-ink-2">
      <summary className="cursor-pointer list-none font-semibold text-ink [&::-webkit-details-marker]:hidden">
        Learned from {asks.length} change{asks.length === 1 ? "" : "s"} you asked for before
        <span className="font-normal text-ink-2"> · applied from the start</span>
      </summary>
      <ul className="mt-2 grid gap-1 list-disc pl-5">{asks.map((a) => <li key={a} className="break-words">&ldquo;{a}&rdquo;</li>)}</ul>
      <p className="mt-2">Taken from changes you asked for on earlier pieces of this kind. To stop it, turn off the Studio&apos;s memory in Settings, under Privacy.</p>
    </details>
  );
}
