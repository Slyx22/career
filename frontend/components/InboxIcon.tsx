"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Envelope in the header with the number of unread messages. Hidden when
 * nobody is signed in. */
// Kept between pages: each page draws its own header, so without this the
// icon would vanish and pop back in on every navigation, shifting the bar.
let lastUnread: number | null = null;

export function InboxIcon() {
  // Shown straight away (it's only rendered for signed-in people); the
  // count fills in when it arrives.
  const [unread, setUnreadState] = useState<number | null>(lastUnread ?? 0);
  const setUnread = (n: number | null) => {
    lastUnread = n;
    setUnreadState(n);
  };
  const pathname = usePathname();

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/messages", { cache: "no-store" })
        // Signed out: no icon. Any other problem: keep the icon, no count.
        .then(async (r) => alive && setUnread(r.status === 401 ? null : r.ok ? (await r.json()).unread : 0))
        .catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    // The Messages page tells us when it has marked messages read.
    window.addEventListener("sirius:inbox", load);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener("sirius:inbox", load);
    };
  }, [pathname]);

  if (unread === null) return null;
  return (
    <Link
      href="/messages"
      className="focus-ring relative flex h-10 w-10 items-center justify-center rounded-full text-slate hover:text-ink"
      aria-label={unread ? `Messages, ${unread} unread` : "Messages"}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="m4 7 8 6 8-6" />
      </svg>
      {unread > 0 && (
        <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
