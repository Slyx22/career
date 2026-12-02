"use client";

import Link from "next/link";
import { useState } from "react";

/**
 * After a check: is this career's industry one of the 3 auto-apply picks?
 * If they already have 3, they can swap this one in.
 */
export function AutoApplyPick({
  family,
  initialFamilies,
  career,
}: {
  family: string;
  initialFamilies: string[];
  career: string;
}) {
  const [families, setFamilies] = useState(initialFamilies);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const isPick = families.includes(family);

  async function save(next: string[], key: string) {
    setBusy(key);
    setError("");
    try {
      const r = await fetch("/api/me/auto-apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ families: next }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Couldn't save that.");
      setFamilies(d.families);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="glass-sheet p-5 sm:p-6" aria-labelledby="auto-pick">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="auto-pick" className="font-display text-lg font-semibold">
            {isPick ? `✓ ${family} is one of your auto-apply picks` : `${family} isn't one of your auto-apply picks`}
          </h2>
          <p className="mt-1 text-sm text-slate">
            {isPick
              ? `Auto-apply can send your CV to ${family} jobs where you clear the employer's bar, in the places you choose.`
              : families.length < 3
                ? `Add it, and auto-apply can send your CV to ${family} jobs too.`
                : `You have 3 picks. Swap one out to let auto-apply look at ${family} jobs, like ${career}.`}
          </p>
        </div>
        <Link href="/auto-apply" className="btn-glass glass shrink-0">Auto-apply settings</Link>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {families.map((f) => (
          <span key={f} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm ${f === family ? "bg-jacaranda/30 text-ink ring-1 ring-jacaranda/60" : "bg-white/[0.07] text-ink"}`}>
            {f}
            {!isPick && families.length >= 3 && (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => save(families.map((x) => (x === f ? family : x)), f)}
                className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-jacaranda-dark hover:bg-white/20"
              >
                {busy === f ? "Swapping…" : `Swap for ${family}`}
              </button>
            )}
          </span>
        ))}
        {!isPick && families.length < 3 && (
          <button type="button" disabled={Boolean(busy)} onClick={() => save([...families, family], "add")} className="btn-primary min-h-0 px-4 py-1.5 text-sm">
            {busy === "add" ? "Adding…" : `Add ${family}`}
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
    </section>
  );
}
