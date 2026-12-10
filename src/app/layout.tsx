import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "The Nexus — Where ambitious minds find their people", description: "A network for ambitious minds to meet, exchange ideas, discover opportunities and build what matters.", icons: { icon: "/nexus-mark.svg" }, metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://example.com") };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
