"use client";

import { useEffect, useState } from "react";

/**
 * The Sirius wordmark: the name only, no symbol. The first I is a forward
 * slash. When the page scrolls, I, I, U and the last S fold away, leaving
 * SR (srmaps). Respects reduced motion through the CSS transition rules.
 */
export function Wordmark({ collapseOnScroll = true, className = "" }: { collapseOnScroll?: boolean; className?: string }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!collapseOnScroll) return;
    const onScroll = () => setCollapsed(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [collapseOnScroll]);

  const fold = `wordmark-fold${collapsed ? " is-folded" : ""}`;
  return (
    <span className={`wordmark ${className}`} aria-label="Sirius">
      <span aria-hidden="true">S</span>
      <span aria-hidden="true" className={`${fold} wordmark-slash`}>
        <svg viewBox="0 0 26 72" className="h-[0.72em] w-[0.26em] overflow-visible">
          <path d="M20 0 L6 72" stroke="currentColor" strokeWidth="10" fill="none" />
        </svg>
      </span>
      <span aria-hidden="true">R</span>
      <span aria-hidden="true" className={fold}>I</span>
      <span aria-hidden="true" className={fold}>U</span>
      <span aria-hidden="true" className={fold}>S</span>
    </span>
  );
}
