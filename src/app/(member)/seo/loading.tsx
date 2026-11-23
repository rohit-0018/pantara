// A loading state rather than an empty one while the page waits (SPEC §Every screen · 4). Only on routes that never 404.
import { PageSkeleton } from "@/ui/Skeleton";

export default function Loading() {
  return <PageSkeleton shape="split" title="Business analytics" />;
}
