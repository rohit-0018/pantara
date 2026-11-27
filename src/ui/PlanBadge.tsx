import { Icon } from "./icons";

const LOOK: Record<string, { cls: string; icon: "crown" | "bolt" | "sprout" }> = {
  house: { cls: "house-badge", icon: "crown" },
  operator: { cls: "op-badge", icon: "bolt" },
};
/** The class that draws a plan's badge, for a mark drawn outside PlanBadge (the Wire's small stamps). */
export const planBadgeClass = (code: string) => LOOK[code]?.cls ?? "plan-badge-free";

/** The member's plan as one pill, in the plan's own scheme (globals --house-*, --op-*): House soft violet with its crown, Operator gold with
 *  a bolt, any other plan grey with a sprout. */
export function PlanBadge({ code, name, compact = false }: { code: string; name: string; compact?: boolean }) {
  const look = LOOK[code] ?? { cls: "plan-badge-free", icon: "sprout" as const };
  return (
    <span className={`${look.cls} relative overflow-hidden shrink-0 inline-flex items-center gap-1.5 h-6 px-2 sm:px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap`}>
      <Icon name={look.icon} size={12} /><span className={compact ? "hidden sm:inline" : undefined}>{name}</span>
    </span>
  );
}
