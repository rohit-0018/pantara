import type { Metadata } from "next";
import { env } from "@/core/env";
import localFont from "next/font/local";
import "./globals.css";
import { viewer } from "@/core/session";
import { Shell } from "@/ui/Shell";
import { unreadCount } from "@/core/notify";
import { termsStatus, companiesOf } from "@/modules/accounts/queries";
import { workInHand } from "@/modules/jobs/rail-queries";
import { unreadMessages } from "@/modules/messages/queries";

const inter = localFont({ src: "./fonts/Inter.woff2", variable: "--font-inter", display: "swap", weight: "100 900", fallback: ["ui-sans-serif", "system-ui", "sans-serif"] });
const archivo = localFont({ src: "./fonts/Archivo.woff2", variable: "--font-archivo", display: "swap", weight: "100 900", fallback: ["ui-sans-serif", "system-ui", "sans-serif"] });
const jbmono = localFont({ src: "./fonts/JetBrainsMono.woff2", variable: "--font-jbmono", display: "swap", weight: "100 800", fallback: ["ui-monospace", "monospace"] });

export const metadata: Metadata = {
  metadataBase: new URL(env().APP_URL), // absolute link-preview images on the host, not localhost (QA row 27)
  title: { default: "Pantara", template: "%s · Pantara" },
  description: "Ask for anything. Offer anything back. Money moves when you both say so.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const actor = await viewer();
  const unread = actor ? await unreadCount(actor.personId) : 0;
  // the rail's badges: work in hand and unread messages, for the company acted as
  const [work, inbox] = actor?.companyId ? await Promise.all([workInHand(actor.companyId), unreadMessages(actor.companyId)]) : [0, 0];
  const terms = actor ? (await termsStatus(actor.personId)).mustReaccept : false;
  const companies = actor ? (await companiesOf(actor.personId)).filter((c) => c.state === "active" || c.state === "restricted") : []; // the bar's switcher
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${archivo.variable} ${jbmono.variable}`}>
      <body>
        <Shell actor={actor} unread={unread} termsDue={terms} companies={companies} badges={{ "/work": work, "/inbox": inbox }}>{children}</Shell>
      </body>
    </html>
  );
}
