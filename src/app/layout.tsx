import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ORBITO • Smart Campus Radar, Notes & Peer Hub",
  description:
    "ORBITO Smart Campus ecosystem powered by ORBI AI, Live JNCT Map, Empty Rooms Finder, Issue Reporter, and Marketplace.",
  icons: {
    icon: "/orbito-logo.png",
    apple: "/orbito-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Inter:wght@400;500;600;700;800&family=Oswald:wght@600;700&family=Space+Grotesk:wght@600;700&display=swap"
        />
      </head>
      <body className="min-h-full bg-[#7C3AED] text-white selection:bg-[#86EFAC] selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
