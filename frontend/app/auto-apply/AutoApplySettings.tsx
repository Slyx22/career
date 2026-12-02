"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AutoApplyStatus } from "@/lib/jobs";

const chip = (on: boolean) =>
  `rounded-full px-3.5 py-1.5 text-sm transition-colors ${
    on ? "bg-jacaranda/35 text-ink ring-1 ring-jacaranda/70" : "bg-white/[0.06] text-slate hover:bg-white/[0.1] hover:text-ink"
  }`;

export function AutoApplySettings() {
  const [s, setS] = useState<AutoApplyStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [families, setFamilies] = useState<string[]>([]);
  const [provinces, setProvinces] = useState<string[]>([]);
  const [remote, setRemote] = useState(true);
  const [cvId, setCvId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  function load(st: AutoApplyStatus) {
    setS(st);
    setEnabled(st.enabled);
    setFamilies(st.families);
    setProvinces(st.provinces);
    setRemote(st.remote);
    setCvId(st.cv_id);
    setEmail(st.email);
    setPhone(st.phone);
  }

  useEffect(() => {
    fetch("/api/me/auto-apply", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(load)
      .catch(() => setFailed(true));
  }, []);

  async function save(next?: { enabled?: boolean }) {
    setBusy(true);
    setError("");
    setSaved("");
    const on = next?.enabled ?? enabled;
    try {
      const r = await fetch("/api/me/auto-apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: on, families, provinces, remote, cv_id: cvId, email, phone }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Couldn't save that.");
      load(d);
      setSaved(
        d.ready
          ? "Saved. Auto-apply is on and is checking open jobs now. Matches appear in My applications under Auto-applied."
          : "Saved. Auto-apply is off."
      );
    } catch (e) {
      setError((e as Error).message);
      if (next?.enabled !== undefined) setEnabled(!on);
    } finally {
      setBusy(false);
    }
  }

  async function deleteCv(id: string) {
    setError("");
    const r = await fetch(`/api/me/cvs/${id}`, { method: "DELETE" });
    const d = await r.json().catch(() => ({}));
    setConfirmDelete(null);
    if (!r.ok) return setError(d.error || "Couldn't delete that CV.");
    load(d);
  }

  if (failed) return <p className="glass-sheet mt-5 p-5 text-sm text-slate">Couldn&apos;t load your settings. Try again in a moment.</p>;
  if (!s) return <div className="skeleton mt-5 h-96" aria-hidden="true" />;

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div className="mt-5 space-y-4">
      <section className="glass-sheet flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="max-w-md">
          <p className="font-display text-lg font-semibold">Auto-apply is {s.ready ? "on" : "off"}</p>
          <p className="mt-1 text-sm text-slate">
            Sirius applies for you, only where your CV clears the employer&apos;s bar, and never as one of more than{" "}
            {s.cap} auto-applicants for a job.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Auto-apply"
          disabled={busy}
          onClick={() => {
            setEnabled(!enabled);
            save({ enabled: !enabled });
          }}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${enabled ? "bg-emerald-500" : "bg-white/15"}`}
        >
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${enabled ? "left-7" : "left-1"}`} />
        </button>
      </section>

      <section className="glass-sheet p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">1. Where you&apos;d work</h2>
        <p className="text-sm text-slate">Location comes first: auto-apply skips jobs anywhere else.</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Provinces">
          {s.provinces_all.map((p) => (
            <button key={p} type="button" aria-pressed={provinces.includes(p)} onClick={() => setProvinces(toggle(provinces, p))} className={chip(provinces.includes(p))}>
              {p}
            </button>
          ))}
        </div>
        <label className="mt-4 flex items-center gap-3 text-sm">
          <input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} className="h-5 w-5 accent-jacaranda-dark" />
          <span>Remote jobs suit me too</span>
        </label>
      </section>

      <section className="glass-sheet p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">2. Your industries <span className="text-sm font-normal text-slate">up to {s.max_picks}</span></h2>
        <p className="text-sm text-slate">
          Each career you check adds its industry. Auto-apply looks at every job in these, so pick the ones you really want.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {families.map((f) => (
            <span key={f} className="inline-flex items-center gap-1.5 rounded-full bg-jacaranda/30 px-3 py-1.5 text-sm text-ink ring-1 ring-jacaranda/60">
              {f}
              <button type="button" aria-label={`Remove ${f}`} onClick={() => setFamilies(families.filter((x) => x !== f))} className="text-slate hover:text-ink">×</button>
            </span>
          ))}
          {families.length === 0 && <span className="text-sm text-slate-light">None yet.</span>}
        </div>
        {families.length < s.max_picks && (
          <select
            aria-label="Add an industry"
            className="glass-field mt-3 w-auto px-4 py-2 text-sm"
            value=""
            onChange={(e) => e.target.value && setFamilies([...families, e.target.value])}
          >
            <option value="">+ Add an industry</option>
            {s.all_families.filter((f) => !families.includes(f)).map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        )}
      </section>

      <section className="glass-sheet p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">3. The CV to send</h2>
        <p className="text-sm text-slate">Only CVs you saved when checking them. Only the text is kept.</p>
        {s.cvs.length === 0 ? (
          <div className="mt-3 rounded-2xl bg-white/[0.05] p-4 text-sm text-slate">
            No saved CVs yet.{" "}
            <Link href="/analyze" className="font-medium text-jacaranda-dark hover:underline">Check your CV</Link> with
            &ldquo;Save this CV to my account&rdquo; ticked.
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {s.cvs.map((cv) => (
              <li key={cv.id} className={`flex flex-wrap items-center gap-3 rounded-2xl px-3.5 py-3 ${cvId === cv.id ? "bg-jacaranda/25 ring-1 ring-jacaranda/70" : "bg-white/[0.05]"}`}>
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input type="radio" name="cv" checked={cvId === cv.id} onChange={() => setCvId(cv.id)} className="accent-jacaranda" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-ink">{cv.filename || cv.first_line || "Saved CV"}</span>
                    <span className="block truncate text-xs text-slate">
                      {cv.careers.length ? `Checked for ${cv.careers.join(", ")}` : "Checked on Sirius"} · saved{" "}
                      {new Date(cv.created_at).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </span>
                </label>
                {confirmDelete === cv.id ? (
                  <span className="flex items-center gap-2 text-xs">
                    <span className="text-slate">Delete it for good?</span>
                    <button type="button" onClick={() => deleteCv(cv.id)} className="rounded-full bg-rose-500/80 px-3 py-1 font-medium text-white">Delete</button>
                    <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-full bg-white/10 px-3 py-1">Keep</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(cv.id)} className="text-xs text-slate hover:text-rose-300">Delete</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="glass-sheet p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">4. How employers reach you</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="glass-field px-4 py-3 text-[15px]" placeholder="name@example.com" aria-label="Email" autoComplete="email" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="glass-field px-4 py-3 text-[15px]" placeholder="Phone (optional)" aria-label="Phone" autoComplete="tel" />
        </div>
      </section>

      <section className="rounded-[28px] bg-white/[0.04] p-5 text-sm sm:p-6">
        <h2 className="font-display text-base font-semibold">How auto-apply decides</h2>
        <ol className="mt-2 space-y-1.5 text-slate">
          <li><span className="font-medium text-ink">1. Location.</span> The job is in a province you chose, or remote if that suits you.</li>
          <li><span className="font-medium text-ink">2. Industry.</span> It&apos;s in one of your {s.max_picks} industries.</li>
          <li><span className="font-medium text-ink">3. Skills.</span> Your CV, scored for that job, clears the employer&apos;s bar.</li>
          <li><span className="font-medium text-ink">4. Best first.</span> At most {s.cap} auto-applicants per job, best scores first.</li>
        </ol>
        <p className="mt-2 text-slate">Every job it applies for shows &ldquo;Why this job?&rdquo; in My applications. Applying yourself is never limited.</p>
      </section>

      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {saved && <p role="status" className="text-sm text-emerald-300">{saved}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Link href="/applications?tab=auto" className="btn-glass glass">My auto-applications</Link>
        <button type="button" className="btn-primary" disabled={busy} onClick={() => save()}>
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
