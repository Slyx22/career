"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { noteText, timeAgo, type NoteKind, type Notification } from "@/lib/jobs";

type Tab = "manual" | "auto";
type Data = { notifications: Notification[]; unread: { auto: number; manual: number } };

const DOT: Record<NoteKind, string> = {
  applied: "bg-slate",
  auto_applied: "bg-jacaranda",
  viewed: "bg-sky-400",
  shortlisted: "bg-brass-light",
  not_a_fit: "bg-slate-light",
  hired: "bg-emerald-400",
};

/** Indeed-style notification box: updates on your applications, with
 * auto-apply kept apart from the ones you sent yourself. Hidden when
 * nobody is signed in. */
// Kept between pages so the bell doesn't vanish and pop back in on every
// navigation (each page draws its own header).
let lastData: Data | null = null;

export function NotificationBell() {
  // Shown straight away (it's only rendered for signed-in people); the
  // updates fill in when they arrive.
  const [data, setDataState] = useState<Data | null>(lastData ?? { notifications: [], unread: { auto: 0, manual: 0 } });
  const setData = useCallback((next: Data | null | ((d: Data | null) => Data | null)) => {
    setDataState((d) => {
      const v = typeof next === "function" ? next(d) : next;
      lastData = v;
      return v;
    });
  }, []);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("manual");
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/me/notifications", { cache: "no-store" });
      // Signed out: no bell. Any other problem: keep the bell, just empty.
      if (r.status === 401) return setData(null);
      if (!r.ok) return setData((d) => d ?? { notifications: [], unread: { auto: 0, manual: 0 } });
      setData(await r.json());
    } catch {
      /* offline: keep what we have */
    }
  }, [setData]);

  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!data) return null;
  const unread = data.unread.auto + data.unread.manual;

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      // Open on the tab with news, then mark everything read.
      if (data && data.unread.auto > 0 && data.unread.manual === 0) setTab("auto");
      if (unread > 0) fetch("/api/me/notifications", { method: "POST" }).catch(() => {});
    } else {
      load();
    }
  }

  const list = data.notifications.filter((n) => n.source === tab);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        className="focus-ring relative flex h-10 w-10 items-center justify-center rounded-full text-slate hover:text-ink"
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        aria-expanded={open}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="glass-sheet glass-popover fixed inset-x-3 top-[4.5rem] z-50 p-4 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[380px]" role="dialog" aria-label="Notifications">
          <div className="flex items-center justify-between">
            <p className="font-display text-base font-semibold">Notifications</p>
            <Link href="/applications" className="text-xs text-slate underline" onClick={() => setOpen(false)}>
              My applications
            </Link>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-white/[0.06] p-1 text-sm" role="tablist">
            {([
              ["manual", "You applied", data.unread.manual],
              ["auto", "Auto-applied", data.unread.auto],
            ] as const).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`rounded-full px-3 py-1.5 font-medium ${tab === key ? "lens text-ink" : "text-slate"}`}
              >
                {label}
                {count > 0 && <span className="ml-1.5 rounded-full bg-rose-500/80 px-1.5 text-[10px] text-white">{count}</span>}
              </button>
            ))}
          </div>

          <ul className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto overscroll-contain">
            {list.length === 0 && (
              <li className="px-2 py-6 text-center text-sm text-slate">
                {tab === "auto"
                  ? "Nothing yet. When auto-apply sends your CV, each job shows up here."
                  : "Nothing yet. When you apply, employers' updates show up here."}
              </li>
            )}
            {list.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.source === "auto" ? "/applications?tab=auto" : "/applications"}
                  onClick={() => setOpen(false)}
                  className={`flex gap-3 rounded-2xl px-3 py-2.5 hover:bg-white/[0.06] ${n.read_at ? "" : "bg-white/[0.05]"}`}
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[n.kind]}`} aria-hidden="true" />
                  <span className="flex-1">
                    <span className={`block text-sm leading-snug ${n.read_at ? "text-slate" : "text-ink"}`}>{noteText(n)}</span>
                    <span className="mt-0.5 block text-xs text-slate-light">{timeAgo(n.created_at)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
