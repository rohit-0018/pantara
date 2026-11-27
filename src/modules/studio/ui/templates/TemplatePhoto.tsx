"use client";
// A template's picture: its photo (./photos) filling the box it is put in, through next/image at the size drawn, or the drawing it had
// before when it has no photo yet. The box sets the size; the photo is decoration (the card names the template in words).
import Image from "next/image";
import { photoOf } from "./photos";

export function TemplatePhoto({ label, sizes, fallback, priority = false }: { label: string; sizes: string; fallback: React.ReactNode; priority?: boolean }) {
  const src = photoOf(label);
  if (!src) return <>{fallback}</>;
  return <Image src={src} alt="" fill sizes={sizes} priority={priority} className="tpl-photo object-cover" draggable={false} />;
}
