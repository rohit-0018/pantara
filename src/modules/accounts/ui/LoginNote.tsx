// The sentence a provider sign-in came back with, in the act result's own colours, announced like one (GUIDELINES §6: aria-live).
export function LoginNote({ note }: { note: { tone: "ok" | "no"; says: string } | null }) {
  if (!note) return null;
  const ok = note.tone === "ok";
  return (
    <p role="status" aria-live="polite" className="rounded-[14px] px-4 py-3 text-[13.5px] text-center"
      style={{ background: ok ? "var(--color-verified-room)" : "var(--color-disputed-room)", color: ok ? "var(--color-verified-deep)" : "var(--color-disputed-deep)" }}>{note.says}</p>
  );
}
