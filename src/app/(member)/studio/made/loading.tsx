// The made pieces' loading state: a head, then the cards it lands as (SPEC §Every screen · 4).
import { PageSkeleton } from "@/ui/Skeleton";

export default function Loading() {
  return <PageSkeleton shape="board" title="Made by Pantara AI" />;
}
