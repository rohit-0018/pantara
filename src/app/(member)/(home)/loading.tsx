// Home's loading state (SPEC §Every screen · 4), in its own route group so it never wraps a page that can 404 (design/16-audit-3 row 6).
import { PageSkeleton } from "@/ui/Skeleton";

export default function Loading() {
  return <PageSkeleton shape="home" title="Home" />;
}
