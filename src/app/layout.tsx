import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Archivo } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"], variable: "--font-inter", display: "swap",
  weight: ["400", "500", "600", "700"],
});

/* The display face. Variable width lets headlines compress to billboard
   proportions — the signature trait of the primary reference. */
const archivo = Archivo({
  subsets: ["latin"], variable: "--font-archivo", display: "swap",
  axes: ["wdth"], weight: "variable",
});

const jbmono = JetBrains_Mono({
  subsets: ["latin"], variable: "--font-jbmono", display: "swap",
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Pantara",
  description: "State what you want. Take what you can do. Get it confirmed by the other party.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${archivo.variable} ${jbmono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
