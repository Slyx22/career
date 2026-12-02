"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RETURN_KEY } from "@/lib/returnPath";
import type { PublicJob, RankedCv } from "@/lib/jobs";
import { smoothNavigate } from "@/lib/navigate";

type ApplyResult = { applied: boolean; analysis_id?: string; message?: string; next_steps?: string[] };

const NEW = "new"; // the "upload a different CV" choice
const f = "glass-field px-3 py-2.5 text-sm";

function draftKey(jobId: string) {
  return `sirius:apply-draft:${jobId}`;
}

/**
 * Applying on Sirius. Signed-in people choose from the CVs they've already
 * checked, each scored for THIS job and ranked best first. They can pick
 * any of them, and "Why 72%?" opens the full evaluation; Back returns here
 * with everything as it was. A new CV can be uploaded too: it hasn't been
 * checked yet, so Sirius checks it as they apply.
 *
 * The chosen CV lives in the page address (?cv=), set by the parent with
 * history.replaceState, so returning from an evaluation restores it.
 */
export function ApplyPanel({
  job,
  cvId,
  setCvId,
  onCancel,
}: {
  job: PublicJob;
  cvId: string | null;
  setCvId: (id: string | null) => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [cvs, setCvs] = useState<RankedCv[] | null>(null);
  const [already, setAlready] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [saveNew, setSaveNew] = useState(true);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ApplyResult | null>(null);

  // Their CVs, scored for this job; and contact details they gave before.
  useEffect(() => {
    let alive = true;
    fetch(`/api/jobs/${job.id}/my-cvs`, { cache: "no-store" })
      .then(async (r) => {
        if (!alive) return;
        if (r.status === 401) {
          setSignedIn(false);
          setCvs([]);
          return;
        }
        const d = await r.json().catch(() => ({}));
        setSignedIn(true);
        const list: RankedCv[] = d.cvs || [];
        setCvs(list);
        setAlready(Boolean(d.already_applied));
        if (!cvId || (cvId !== NEW && !list.some((c) => c.id === cvId))) setCvId(list[0]?.id ?? NEW);
      })
      .catch(() => {
        if (alive) {
          setSignedIn(null);
          setCvs([]);
        }
      });
    try {
      const d = JSON.parse(sessionStorage.getItem(draftKey(job.id)) || "{}");
      if (d.email) setEmail(d.email);
      if (d.phone) setPhone(d.phone);
    } catch {
      /* nothing saved */
    }
    fetch("/api/me/auto-apply", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((a) => {
        if (!alive || !a) return;
        setEmail((e) => e || a.email || "");
        setPhone((p) => p || a.phone || "");
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [job.id]);

  // Keep typed contact details if they step away to an evaluation.
  useEffect(() => {
    try {
      sessionStorage.setItem(draftKey(job.id), JSON.stringify({ email, phone }));
    } catch {
      /* storage blocked */
    }
  }, [job.id, email, phone]);

  async function why(cv: RankedCv) {
    setOpening(cv.id);
    setError("");
    try {
      const r = await fetch(`/api/jobs/${job.id}/cv-preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cv_id: cv.id }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Couldn't open that evaluation.");
      const from = window.location.pathname + window.location.search;
      const to = `/results/${d.analysis_id}?from=${encodeURIComponent(from)}`;
      try {
        sessionStorage.setItem(RETURN_KEY, JSON.stringify({ from, to }));
      } catch {
        /* the evaluation page falls back to the address */
      }
      smoothNavigate(router, to);
    } catch (e) {
      setError((e as Error).message);
      setOpening(null);
    }
  }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!consent) {
      setError("Tick the box to share your CV with the employer.");
      return;
    }
    setBusy(true);
    try {
      let r: Response;
      if (cvId && cvId !== NEW) {
        r = await fetch(`/api/jobs/${job.id}/apply`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cv_id: cvId, email, phone, consent: "yes" }),
        });
      } else {
        const form = new FormData(e.currentTarget);
        if (!(form.get("file") as File)?.size) throw new Error("Add your CV.");
        form.set("email", email);
        form.set("phone", phone);
        form.set("consent", "yes");
        if (signedIn && saveNew) form.set("save_cv", "yes");
        r = await fetch(`/api/jobs/${job.id}/apply`, { method: "POST", body: form });
      }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Couldn't send your application.");
      setResult(d);
      try {
        sessionStorage.removeItem(draftKey(job.id));
      } catch {
        /* ignore */
      }
    } catch (err) {
      setError((err as Error).message || "Couldn't send your application.");
    } finally {
      setBusy(false);
    }
  }

  if (result?.applied) {
    return (
      <div className="mt-5 rounded-2xl bg-emerald-500/15 p-5">
        <p className="font-display text-lg font-semibold text-emerald-200">Application sent</p>
        <p className="mt-1 text-sm text-emerald-200">
          {job.company} now has your CV and its readiness score for this job.{" "}
          {signedIn ? "Updates from them will appear in your notifications." : "You'll hear from them directly."}
        </p>
        {result.analysis_id && (
          <Link href={`/results/${result.analysis_id}`} className="mt-3 inline-block text-sm font-medium underline">
            See how to strengthen your CV for jobs like this
          </Link>
        )}
      </div>
    );
  }

  if (already) {
    return (
      <div className="mt-5 rounded-2xl bg-white/[0.06] p-5 text-sm">
        <p className="font-medium text-ink">You&apos;ve already applied for this job.</p>
        <Link href="/applications" className="mt-2 inline-block text-jacaranda-dark hover:underline">
          See it in My applications →
        </Link>
      </div>
    );
  }

  if (cvs === null) {
    return (
      <div className="mt-5 space-y-2" aria-hidden="true">
        <div className="skeleton h-16" />
        <div className="skeleton h-16" />
      </div>
    );
  }

  const usingNew = !cvId || cvId === NEW;
  const chosen = cvs.find((c) => c.id === cvId);

  return (
    <form onSubmit={send} className="mt-5 space-y-4">
      {cvs.length > 0 && (
        <fieldset>
          <legend className="text-sm font-medium text-ink">Choose a CV</legend>
          <p className="text-xs text-slate">Your checked CVs, scored for this job, best match first. You can send any of them.</p>
          <ul className="mt-2 space-y-2">
            {cvs.map((cv, i) => {
              const on = cvId === cv.id;
              return (
                <li key={cv.id}>
                  <label className={`flex cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-3 ${on ? "bg-jacaranda/25 ring-1 ring-jacaranda/70" : "bg-white/[0.05] hover:bg-white/[0.08]"}`}>
                    <input type="radio" name="cv" checked={on} onChange={() => setCvId(cv.id)} className="accent-jacaranda" />
                    <span className="w-11 shrink-0 font-display text-lg font-semibold tabular-nums">{cv.score}%</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-ink">
                        {cv.filename || cv.first_line || "Saved CV"}
                        {i === 0 && cvs.length > 1 && <span className="ml-2 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] text-emerald-300">Best match</span>}
                      </span>
                      <span className="block truncate text-xs text-slate">
                        {cv.careers.length ? `Checked for ${cv.careers.join(", ")}` : "Checked on Sirius"} · saved{" "}
                        {new Date(cv.created_at).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        why(cv);
                      }}
                      disabled={opening !== null}
                      className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-jacaranda-dark hover:bg-white/15"
                    >
                      {opening === cv.id ? "Opening…" : `Why ${cv.score}%?`}
                    </button>
                  </label>
                </li>
              );
            })}
            <li>
              <label className={`flex cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-3 ${usingNew ? "bg-jacaranda/25 ring-1 ring-jacaranda/70" : "bg-white/[0.05] hover:bg-white/[0.08]"}`}>
                <input type="radio" name="cv" checked={usingNew} onChange={() => setCvId(NEW)} className="accent-jacaranda" />
                <span className="text-sm text-ink">Upload a different CV</span>
              </label>
            </li>
          </ul>
        </fieldset>
      )}

      {usingNew && (
        <div className="space-y-3">
          <p className="rounded-2xl bg-brass/15 px-3.5 py-2.5 text-sm text-slate">
            <span className="font-medium text-brass-dark">This CV hasn&apos;t been checked yet.</span> Sirius checks it against
            this job as you apply, and the employer sees the score.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input name="first_name" required className={f} placeholder="First name" aria-label="First name" />
            <input name="surname" required className={f} placeholder="Surname" aria-label="Surname" />
          </div>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Your CV</span>
            <input name="file" type="file" accept=".pdf,.doc,.docx,.odt,.rtf,.txt" className="text-sm" />
          </label>
          {signedIn && (
            <label className="flex items-start gap-2 text-sm text-slate">
              <input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} className="mt-1" />
              <span>Save it to my account too, to apply with it in one tap and use auto-apply.</span>
            </label>
          )}
        </div>
      )}

      {!usingNew && chosen && (
        <p className="text-sm text-slate">
          Applying as <span className="font-medium text-ink">{`${chosen.first_name} ${chosen.surname}`.trim() || "you"}</span>
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={f} placeholder="name@example.com" aria-label="Email" autoComplete="email" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} className={f} placeholder="Phone (optional)" aria-label="Phone" autoComplete="tel" />
      </div>

      {signedIn === false && (
        <p className="rounded-2xl bg-white/[0.06] p-3 text-sm text-slate">
          <span className="font-medium text-ink">Sign in to get updates</span> and to apply with a CV you&apos;ve already
          checked. Use the account button at the top right.
        </p>
      )}

      <label className="flex items-start gap-2 text-sm text-slate">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
        <span>
          Share my CV, readiness score and contact details with {job.company}. See the{" "}
          <Link href="/privacy" className="underline">Privacy Policy</Link>.
        </span>
      </label>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? (usingNew ? "Checking and sending…" : "Sending…") : "Send application"}
        </button>
        <button type="button" className="btn-glass" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
