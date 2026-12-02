"use client";

import { useState } from "react";

/**
 * How people apply: on Sirius (recommended) or on the employer's own site.
 * Picking their own site explains what they give up, and "More about
 * auto-apply" re-tells why it isn't the flood employers might expect.
 */
export function ApplyMethod({
  mode,
  setMode,
  url,
  setUrl,
  cap,
}: {
  mode: "sirius" | "external";
  setMode: (m: "sirius" | "external") => void;
  url: string;
  setUrl: (v: string) => void;
  cap: number;
}) {
  const [more, setMore] = useState(false);

  const card = (on: boolean) =>
    `relative rounded-2xl p-4 text-left transition-colors ${on ? "bg-jacaranda/25 ring-1 ring-jacaranda/70" : "bg-white/[0.05] hover:bg-white/[0.08]"}`;

  return (
    <section>
      <h2 className="font-display text-lg font-semibold">How should people apply?</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="How people apply">
        <button type="button" role="radio" aria-checked={mode === "sirius"} onClick={() => setMode("sirius")} className={card(mode === "sirius")}>
          <span className="absolute right-3 top-3 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300">Recommended</span>
          <span className="block font-medium text-ink">On Sirius</span>
          <span className="mt-1 block text-sm text-slate">Applicants arrive ranked, with a skill breakdown, plus auto-apply.</span>
        </button>
        <button type="button" role="radio" aria-checked={mode === "external"} onClick={() => setMode("external")} className={card(mode === "external")}>
          <span className="block font-medium text-ink">On your own site</span>
          <span className="mt-1 block text-sm text-slate">Job seekers see &ldquo;Apply on company site&rdquo; and leave Sirius.</span>
        </button>
      </div>

      {mode === "external" && (
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="apply-url" className="mb-1.5 block text-sm font-medium">Link to apply on your site</label>
            <div className="glass-field flex items-center gap-1 px-4 py-3 text-[15px]">
              <span className="text-slate-light">https://</span>
              <input
                id="apply-url"
                className="w-full bg-transparent outline-none placeholder:text-slate-light"
                value={url}
                onChange={(e) => setUrl(e.target.value.replace(/^https?:\/\//i, ""))}
                placeholder="careers.kopano.co.za/jobs/42"
                inputMode="url"
              />
            </div>
            <p className="mt-1.5 text-xs text-slate">Job seekers won&apos;t see the link itself, just an &ldquo;Apply on company site&rdquo; button.</p>
          </div>

          <div className="rounded-2xl bg-brass/15 p-4 text-sm">
            <p className="font-medium text-brass-dark">What you give up by sending people away</p>
            <ul className="mt-2 space-y-1.5 text-slate">
              <li>• <span className="text-ink">No ranking.</span> CVs arrive on your site unsorted, with no readiness score or skill breakdown.</li>
              <li>• <span className="text-ink">No auto-apply.</span> Strong candidates who didn&apos;t see your post can&apos;t be matched to you.</li>
              <li>• <span className="text-ink">No updates for applicants</span>, so fewer people finish applying.</li>
            </ul>
            <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="mt-3 font-medium text-jacaranda-dark hover:underline">
              {more ? "Less about auto-apply" : "More about auto-apply"}
            </button>
            {more && (
              <div className="mt-3 rounded-xl bg-black/20 p-4">
                <p className="text-ink">
                  Auto-apply on Sirius is a <span className="font-semibold">filter, not a flood.</span> Most auto-apply tools send every CV
                  everywhere. Ours works the other way round:
                </p>
                <ol className="mt-3 space-y-2 text-slate">
                  <li><span className="font-medium text-ink">1. Checked first.</span> Nobody can auto-apply until their CV has been scored, skill by skill.</li>
                  <li><span className="font-medium text-ink">2. Only above your bar.</span> You set the lowest score an auto-applicant needs. Below it, they never reach you.</li>
                  <li><span className="font-medium text-ink">3. Never more than {cap}.</span> At most {cap} auto-applicants per job, labelled &ldquo;Auto-matched&rdquo;.</li>
                  <li><span className="font-medium text-ink">4. Ranked best first</span>, with the reason for every rank.</li>
                </ol>
                <p className="mt-3 text-slate">
                  It finds good people who weren&apos;t searching today, so you don&apos;t have to.
                </p>
                <button type="button" onClick={() => setMode("sirius")} className="btn-primary mt-4">
                  Take applications on Sirius
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
