import type { Metadata, Viewport } from "next";
import "./globals.css";
import { bodyFont, displayFont, markFont } from "./fonts";
import AuthProvider from "@/components/AuthProvider";
import { Suspense } from "react";
import { MobileTabBar } from "@/components/MobileTabBar";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { NavigationTransitions } from "@/components/NavigationTransitions";

// Fonts: see app/fonts.ts (self-hosted, preloaded, no layout jump).

export const metadata: Metadata = {
  // Makes share-preview image links absolute (needed by LinkedIn/WhatsApp).
  metadataBase: new URL("https://srmaps.co.za"),
  title: { default: "Sirius · Maps your way", template: "%s" },
  description:
    "Find jobs you can actually get. Sirius scores your CV against every job, and shows employers why you fit.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the glass tab bar sit above the iPhone home indicator
  themeColor: "#05060c",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable} ${markFont.variable}`}>
      <head>
        {/* Impact.com site ownership verification — keep exactly as given. */}
        <meta
          name="impact-site-verification"
          // @ts-expect-error Impact requires the non-standard `value` attribute
          value="23d30387-b03b-49c0-b76e-22600aff9a68"
        />
      </head>
      <body className="font-body text-ink antialiased">
        <AuthProvider>
          {/* The frame (header, footer, tab bar) is built once and stays put
              while pages change underneath it, so it never flickers. The
              first screen is always full height, so content loading in
              never pushes a visible footer around. */}
          <div className="min-h-dvh">
            <Header />
            {children}
          </div>
          <Footer />
          <MobileTabBar />
          <Suspense fallback={null}>
            <NavigationTransitions />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
