// Every surface naming two companies links to their shared page (SPEC §Two companies together · 7, U3). A test greps for this component.
import Link from "next/link";

export function PairLink({ handle, className, label = "shared page" }: { handle: string; className?: string; label?: string }) {
  return <Link href={`/with/${handle}`} className={className ?? "underline"}>{label}</Link>;
}
