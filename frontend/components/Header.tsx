"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountButton, WhenSignedIn } from "@/components/AuthSection";
import { Wordmark } from "@/components/Wordmark";
import { NotificationBell } from "@/components/NotificationBell";
import { InboxIcon } from "@/components/InboxIcon";

// The same links for everyone, so the bar never changes shape when
// sign-in finishes loading. Signed-out people who tap "My applications" or
// "My certificates" are asked to sign in there.
const NAV = [
  { href: "/jobs", label: "Jobs", show: "" },
  { href: "/analyze", label: "Check my CV", show: "" },
  { href: "/applications", label: "My applications", show: "hidden lg:inline-flex" },
  { href: "/employers", label: "For employers", show: "" },
  { href: "/dashboard", label: "My certificates", show: "hidden xl:inline-flex" },
];

/**
 * Floating glass bar. On phones it holds just the logo and the account
 * button; the main navigation moves to the tab bar at the bottom.
 */
export function Header() {
  const pathname = usePathname() || "/";

  return (
    <header
      className="site-header fixed inset-x-0 z-50 px-3 print:hidden sm:px-6"
      style={{ top: "calc(0.75rem + env(safe-area-inset-top, 0px))" }}
    >
      <div className="glass relative mx-auto flex h-14 max-w-5xl items-center gap-2 rounded-full pl-3 pr-2.5 sm:pl-4">
        <Link href="/" className="focus-ring flex shrink-0 items-center gap-2 rounded-full pr-2" aria-label="Home">
          <Wordmark className="text-xl text-ink" />
        </Link>

        {/* Centred, so nothing appearing on the right can push it about. */}
        <nav className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`focus-ring items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                  item.show || "inline-flex"
                } ${active ? "lens text-ink" : "text-slate hover:text-ink"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 pl-1">
          <WhenSignedIn>
            <InboxIcon />
            <NotificationBell />
          </WhenSignedIn>
          <AccountButton />
        </div>
      </div>
    </header>
  );
}
