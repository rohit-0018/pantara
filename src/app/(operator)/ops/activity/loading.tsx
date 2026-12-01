// A loading state rather than an empty one while the page waits (SPEC §Every screen · 4).
import { PageSkeleton } from "@/ui/Skeleton";

export default function Loading() {
  return <PageSkeleton shape="list" title="activity" />;
}
