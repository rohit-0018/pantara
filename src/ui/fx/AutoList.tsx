"use client";
import { useAutoAnimate } from "@formkit/auto-animate/react";

/** A list whose rows ease in, out and into place when they change; auto-animate honours reduced motion itself (design/11). */
export function AutoList({ as = "div", children, ...rest }: { as?: "div" | "ul" | "ol" | "nav" } & React.HTMLAttributes<HTMLElement>) {
  const [ref] = useAutoAnimate({ duration: 200 });
  const T = as as "div";
  return <T ref={ref as React.Ref<HTMLDivElement>} {...rest}>{children}</T>;
}
