import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { MotionRoot } from "@/components/MotionRoot";

/* ⛔ THE FONTS ARE SELF-HOSTED, AND THIS IS NOT A PREFERENCE.

   An agent walking every route found the thing that had been quietly distorting
   every judgement in this project: `next/font/google` COULD NOT REACH
   fonts.googleapis.com from the build, so Archivo — the display face, every
   heading in the product and the monumental word on the landing page — had
   never once downloaded. Next generated a metric-matched "Archivo Fallback"
   from the system stack, so the layout was right and the letterforms were not,
   and nothing in the console said so on the page.

   dev.log: "Failed to download Archivo from Google Fonts. Using a fallback font
   instead." Every screenshot read this session was reading a substitute face.

   Self-hosted, it cannot happen again: the files are in the repo, they are
   served from this origin, and a missing one is a build error rather than a
   silent substitution. The fallback stacks are kept underneath anyway. */
const inter = localFont({
  src: "./fonts/Inter.woff2",
  variable: "--font-inter", display: "swap", weight: "100 900",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

/* The display face. Variable width lets headlines compress to billboard
   proportions — the signature trait of the primary reference. */
const archivo = localFont({
  src: "./fonts/Archivo.woff2",
  variable: "--font-archivo", display: "swap", weight: "100 900",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

const jbmono = localFont({
  src: "./fonts/JetBrainsMono.woff2",
  variable: "--font-jbmono", display: "swap", weight: "100 800",
  fallback: ["ui-monospace", "SFMono-Regular", "monospace"],
});

export const metadata: Metadata = {
  title: "Pantara",
  description: "State what you want. Take what you can do. Get it confirmed by the other party.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${archivo.variable} ${jbmono.variable}`}>
      <body><MotionRoot>{children}</MotionRoot></body>
    </html>
  );
}
