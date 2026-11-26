// Every surface naming two companies links to their shared page (SPEC §Two companies together · 7, U3). A test greps for this component.
import Link from "next/link";

export function PairLink({ handle, className, label = "shared page", children, title }: { handle: string; className?: string; label?: string;
  /** drawn instead of the label (an icon); the label is then the link's name for a screen reader */ children?: React.ReactNode; title?: string }) {
  return <Link href={`/with/${handle}`} className={className ?? "underline"} aria-label={children ? label : undefined} title={title}>{children ?? label}</Link>;
}
