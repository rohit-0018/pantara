// The Insights page's loading state: a head, then the sections it lands as (SPEC §Every screen · 4).
import { PageSkeleton } from "@/ui/Skeleton";

export default function Loading() {
  return <PageSkeleton shape="board" title="Insights" />;
}
