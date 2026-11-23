// The analytics' loading state: a head, then the grid of square cards it lands as (SPEC §Every screen · 4).
import { PageSkeleton } from "@/ui/Skeleton";

export default function Loading() {
  return <PageSkeleton shape="board" title="Business Analytics" />;
}
