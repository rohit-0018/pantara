// The loading state of a page is the prototype's route loader (user 2026-11-26; SPEC §Every screen · 4).
import { clsx } from "clsx";
import "./skeleton.css";
import { RouteLoader } from "./RouteLoader";

export type SkeletonShape = "board" | "list" | "form" | "split" | "home";

export const Block = ({ className }: { className?: string }) => <div aria-hidden className={clsx("sk rounded-[20px] bg-sunk", className)} />;

export function PageSkeleton({ title }: { shape: SkeletonShape; /** what is loading, said in words: "My Work", "the Market" */ title: string }) {
  return <RouteLoader title={title} />;
}
