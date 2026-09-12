import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pantara",
  description: "A market for work that somebody else confirmed.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
