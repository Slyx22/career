import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/instrument-sans/400.css";
import "@fontsource/instrument-sans/500.css";
import "@fontsource/instrument-sans/600.css";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import { MobileTabBar } from "@/components/MobileTabBar";

// Fonts are self-hosted via @fontsource (no request to Google, works offline).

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
  themeColor: "#0b0d1a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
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
          {children}
          <MobileTabBar />
        </AuthProvider>
      </body>
    </html>
  );
}
