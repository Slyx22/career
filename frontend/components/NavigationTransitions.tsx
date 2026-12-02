"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAVIGATE_EVENT, type NavigateDetail } from "@/lib/navigate";

/**
 * Smooth page changes, iOS-style.
 *
 * Tapping a link (or a page changing on its own, see lib/navigate.ts)
 * crossfades the old page into the new one with the browser's View
 * Transitions (iOS 18+, Chrome, Edge, Firefox): the old page fades out
 * while the new one fades in, with the header and tab bar held still. The
 * crossfade waits until the new page has content, so it never fades into
 * an empty page.
 *
 * A slow page (the engine waking up) never leaves the screen frozen: after
 * a moment the crossfade lets go, a thin bar shows the page is coming, and
 * the new page eases in when it arrives. Browsers without View Transitions
 * keep normal navigation with the same bar and an ease-in.
 *
 * Browser back/forward is left alone: iOS has its own swipe animation.
 */
const FREEZE_LIMIT_MS = 450;
const SHOW_BAR_AFTER_MS = 180;
const BAR_GIVE_UP_MS = 12000; // never leave the bar on if a page doesn't change
// A second tap on the same link (or Back) while the first is still on its
// way, or just after it arrived, is a double tap: ignored, so Back never
// goes back twice.
const REPEAT_TAP_MS = 2000;
const REPEAT_AFTER_ARRIVAL_MS = 400;

type VT = { finished: Promise<void> };
type StartVT = (cb: () => Promise<void>) => VT;

function internalHref(e: MouseEvent): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.("a");
  if (!a || !a.href) return null;
  if ((a.target && a.target !== "_self") || a.hasAttribute("download") || "noTransition" in a.dataset) return null;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  // Files and API links (certificate PDF and images) are real downloads.
  if (url.pathname.startsWith("/api/") || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) return null;
  // Same page (or just a #section on it): let the browser handle it.
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
  return url.pathname + url.search + url.hash;
}

function mainReady() {
  const main = document.querySelector("main");
  return Boolean(main && main.getBoundingClientRect().height > 80 && (main.textContent || "").trim().length > 0);
}

export function NavigationTransitions() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const arrived = useRef<(() => void) | null>(null);
  const poller = useRef<ReturnType<typeof setInterval> | null>(null);
  const barTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const giveUp = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<(() => void) | null>(null); // ends an unfinished crossfade quietly
  const generation = useRef(0);
  const inFlight = useRef<{ key: string; until: number } | null>(null);
  const [loading, setLoadingState] = useState(false);

  const setLoading = (on: boolean) => {
    if (giveUp.current) clearTimeout(giveUp.current);
    if (on) giveUp.current = setTimeout(() => setLoadingState(false), BAR_GIVE_UP_MS);
    setLoadingState(on);
  };

  // The address changed: the new page is (nearly) here.
  useEffect(() => {
    if (barTimer.current) clearTimeout(barTimer.current);
    setLoading(false);
    // Arrived: soon, a tap is a new navigation rather than a double tap.
    const last = inFlight.current;
    if (last) last.until = Math.min(last.until, Date.now() + REPEAT_AFTER_ARRIVAL_MS);

    // A late page has started easing in; tidy the markers once it's done.
    const root = document.documentElement;
    if (root.dataset.late) {
      setTimeout(() => {
        delete root.dataset.late;
        document.querySelectorAll("main[data-leaving]").forEach((m) => m.removeAttribute("data-leaving"));
      }, 700);
    }

    // Finish the crossfade once the new page has something on screen (its
    // code may still be arriving). Kept in refs so a page that tidies its
    // own address straight away (job search) can't cancel it. Rendering is
    // paused during the crossfade, so poll with timers, not frames.
    const finish = arrived.current;
    arrived.current = null;
    if (!finish) return;
    if (mainReady()) return finish();
    if (poller.current) clearInterval(poller.current);
    const started = Date.now();
    poller.current = setInterval(() => {
      if (mainReady() || Date.now() - started > FREEZE_LIMIT_MS) {
        if (poller.current) clearInterval(poller.current);
        poller.current = null;
        finish();
      }
    }, 16);
  }, [pathname, searchParams]);

  useEffect(() => {
    const start = (document as Document & { startViewTransition?: StartVT }).startViewTransition;
    const canTransition = typeof start === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function startBar() {
      if (barTimer.current) clearTimeout(barTimer.current);
      barTimer.current = setTimeout(() => setLoading(true), SHOW_BAR_AFTER_MS);
    }

    /**
     * Runs a navigation inside a crossfade (or plainly, with the bar).
     * `key` names the destination ("back" or the address) so a double tap
     * on the same thing is ignored.
     */
    function go(key: string, navigate: () => void) {
      const now = Date.now();
      const last = inFlight.current;
      if (last && last.key === key && now < last.until) return;
      inFlight.current = { key, until: now + REPEAT_TAP_MS };
      if (!canTransition || !start) {
        startBar();
        navigate();
        return;
      }
      const mine = ++generation.current;
      const root = document.documentElement;
      start.call(document, () => {
        return new Promise<void>((resolve) => {
          // A newer tap took over before this crossfade began: skip it, so
          // the last tap always wins.
          if (mine !== generation.current) return resolve();
          // An older crossfade still waiting for its page is replaced by
          // this one: end it quietly (no bar, no late ease-in).
          pending.current?.();
          let settled = false;
          const settle = () => {
            if (settled) return false;
            settled = true;
            clearTimeout(limit);
            if (pending.current === done) pending.current = null;
            if (arrived.current === done) arrived.current = null;
            return true;
          };
          const done = () => {
            if (settle()) resolve();
          };
          // A slow page shouldn't freeze the screen: let go, show the bar,
          // and let the new page ease in by itself when it arrives.
          const limit = setTimeout(() => {
            if (!settle()) return;
            document.querySelector("main")?.setAttribute("data-leaving", "");
            root.dataset.late = "1";
            setLoading(true);
            resolve();
          }, FREEZE_LIMIT_MS);
          pending.current = done;
          arrived.current = done;
          navigate();
        });
      });
    }

    function onClick(e: MouseEvent) {
      const href = internalHref(e);
      if (!href) return;
      if (!canTransition) {
        startBar(); // Next's own link handling navigates; we just show progress
        return;
      }
      e.preventDefault(); // ours from here: Next's Link checks defaultPrevented
      go(href, () => router.push(href));
    }

    function onNavigate(e: Event) {
      const detail = (e as CustomEvent<NavigateDetail>).detail;
      detail.handled = true;
      if (detail.back) go("back", () => router.back());
      else if (detail.href) {
        const href = detail.href;
        go(href, () => (detail.replace ? router.replace(href) : router.push(href)));
      }
    }

    document.addEventListener("click", onClick, true); // before Next's Link
    window.addEventListener(NAVIGATE_EVENT, onNavigate);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(NAVIGATE_EVENT, onNavigate);
    };
  }, [router]);

  return (
    <div
      aria-hidden="true"
      className={`nav-progress pointer-events-none fixed inset-x-0 z-[70] h-[3px] print:hidden ${loading ? "is-on" : ""}`}
    />
  );
}
