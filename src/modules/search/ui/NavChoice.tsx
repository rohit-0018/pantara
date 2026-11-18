"use client";
// "Show everything" on this device, whatever the company has done, or back to places that open one after another (../unlock). A cookie,
// as the light/night choice is, so the frame reads it before it draws; the page is drawn again with the choice.
import { useRouter } from "next/navigation";
import { NAV_COOKIE } from "../unlock";

export function NavChoice({ all, className, children, onDone }: { /** true: show every place; false: back to one after another */ all: boolean; className?: string; children: React.ReactNode; onDone?: () => void }) {
  const router = useRouter();
  return (
    <button type="button" className={className} onClick={() => {
      document.cookie = all ? `${NAV_COOKIE}=all; path=/; max-age=31536000; samesite=lax` : `${NAV_COOKIE}=; path=/; max-age=0; samesite=lax`;
      onDone?.();
      router.refresh();
    }}>{children}</button>
  );
}
