// A loading state for the list alone (SPEC §Every screen · 4): the list sits in its own route group so this never wraps a detail page that can 404 (design/16-audit-3 row 6).
import { PageSkeleton } from "@/ui/Skeleton";

export default function Loading() {
  return <PageSkeleton shape="list" title="your conversations" />;
}
