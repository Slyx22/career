"use client";

import Link from "next/link";
import { useState } from "react";

// Example applicants for the employer demo (made up, labelled as an example).
const APPLICANTS = [31, 38, 44, 47, 52, 55, 58, 61, 66, 72, 78, 84];

export function BothSides() {
  const [bar, setBar] = useState(50);
  const through = APPLICANTS.filter((s) => s >= bar).length;

  return (
    <section aria-labelledby="both" className="mx-auto max-w-5xl scroll-mt-28 px-4 py-24 sm:px-6">
      <h2 id="both" className="max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        One score, read by both sides
      </h2>
      <p className="mt-3 max-w-xl leading-relaxed text-slate">
        Job seekers see what to improve. Employers see why someone fits. Nobody gets a pile of unread CVs.
      </p>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <article className="glass-sheet flex flex-col p-6">
          <p className="text-sm font-medium text-jacaranda-dark">Looking for work</p>
          <h3 className="mt-1 font-display text-xl font-semibold">Know where every application stands</h3>
          <ul className="mt-5 space-y-2 text-sm" aria-label="Example updates">
            {[
              ["bg-brass-light", "Kopano Logistics shortlisted you for Junior data analyst", "2 h ago"],
              ["bg-sky-400", "Ubuntu Telecoms reviewed your application", "yesterday"],
              ["bg-jacaranda", "Auto-apply sent your CV to Bright Hill Studio", "2 days ago"],
            ].map(([dot, text, when]) => (
              <li key={text} className="flex gap-3 rounded-2xl bg-white/[0.05] px-4 py-3 transition-colors hover:bg-white/[0.08]">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
                <span className="flex-1">
                  {text}
                  <span className="block text-xs text-slate-light">{when}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-slate">
            No more applying into silence. Every review, shortlist and decision lands in your notifications.
          </p>
          <Link href="/analyze" className="btn-primary mt-6 self-start">
            Check my CV
          </Link>
        </article>

        <article className="glass-sheet flex flex-col p-6">
          <p className="text-sm font-medium text-jacaranda-dark">Hiring</p>
          <h3 className="mt-1 font-display text-xl font-semibold">Set the bar. See who clears it.</h3>
          <div className="mt-6" aria-label="Example applicants by readiness score">
            <div className="relative h-16 rounded-2xl bg-white/[0.04]">
              <div className="absolute inset-y-2 border-l-2 border-dashed border-rose-400/80" style={{ left: `${bar}%` }} aria-hidden="true" />
              {APPLICANTS.map((s, i) => (
                <span
                  key={i}
                  className={`absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full transition-all duration-300 ${s >= bar ? "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]" : "bg-white/20"}`}
                  style={{ left: `${s}%`, top: `${i % 2 ? 38 : 18}px` }}
                  aria-hidden="true"
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-slate-light" aria-hidden="true">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>
          <label className="mt-4 flex items-center gap-4 text-sm">
            <span className="shrink-0">Auto-apply bar</span>
            <input type="range" min={20} max={90} step={5} value={bar} onChange={(e) => setBar(Number(e.target.value))} className="flex-1 accent-jacaranda" />
            <span className="w-10 text-right font-display font-semibold">{bar}%</span>
          </label>
          <p className="mt-3 text-sm text-slate">
            <span className="font-medium text-ink">{through} of {APPLICANTS.length}</span> example applicants clear it.
            People who apply themselves always reach you, ranked best match first.
          </p>
          <Link href="/employers/jobs/new" className="btn-glass glass mt-6 self-start">
            Post a job free
          </Link>
        </article>
      </div>
    </section>
  );
}
