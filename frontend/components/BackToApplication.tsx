"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RETURN_KEY } from "@/lib/returnPath";
import { smoothBack, smoothNavigate } from "@/lib/navigate";


/**
 * "Back to your application" on an evaluation opened from the apply panel.
 * When the page before this one really is that application, it steps back
 * through the browser's own history, so the browser's Back button and this
 * one always agree. Otherwise (opened later, or after visiting other
 * pages) it goes to the application's address instead, never to a page
 * the person wasn't on.
 */
export function BackToApplication({ from }: { from: string }) {
  const router = useRouter();
  const [direct, setDirect] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(RETURN_KEY);
      const token = raw ? JSON.parse(raw) : null;
      const here = window.location.pathname + window.location.search;
      if (token && token.from === from && token.to === here) {
        setDirect(true);
        // Used up: coming back here later from somewhere else isn't "direct".
        sessionStorage.removeItem(RETURN_KEY);
      }
    } catch {
      /* storage blocked: use the address */
    }
  }, [from]);

  function goBack() {
    if (direct && window.history.length > 1) smoothBack(router);
    else smoothNavigate(router, from);
  }

  return (
    <div className="sticky top-[5.25rem] z-40 print:hidden">
      <div className="glass flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5">
        <button type="button" onClick={goBack} className="btn-primary min-h-0 px-4 py-2 text-sm">
          ← Back to your application
        </button>
        <span className="text-xs text-slate">Nothing is sent until you press Send.</span>
      </div>
    </div>
  );
}
