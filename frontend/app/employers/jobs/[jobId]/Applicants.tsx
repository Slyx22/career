"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { STATUS_LABEL, type Application, type ApplicationStatus } from "@/lib/jobs";

function bandColour(score: number) {
  if (score >= 70) return "bg-emerald-600";
  if (score >= 50) return "bg-brass";
  return "bg-rose-500";
}

export function Applicants({ initial }: { initial: Application[] }) {
  const [apps, setApps] = useState(initial);
  const [openId, setOpenId] = useState<string | null>(initial[0]?.id ?? null);
  const [cvOpen, setCvOpen] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState<string | null>(null);
  const [error, setError] = useState("");
  const seen = useRef(new Set<string>());

  // Opening an applicant tells them their application was reviewed.
  useEffect(() => {
    if (!openId || seen.current.has(openId)) return;
    seen.current.add(openId);
    fetch(`/api/employer/applications/${openId}/viewed`, { method: "POST" }).catch(() => {});
  }, [openId]);

  async function setStatus(id: string, status: ApplicationStatus) {
    setError("");
    const r = await fetch(`/api/employer/applications/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      setError(d.error || "Couldn't update. Try again.");
      return;
    }
    setApps((list) => list.map((a) => (a.id === id ? { ...a, status } : a)));
  }

  if (apps.length === 0) {
    return (
      <div className="glass-sheet mt-6 p-6 text-center">
        <p className="font-display text-lg font-semibold">No applicants yet</p>
        <p className="mt-1 text-sm text-slate">When people apply, they&apos;ll appear here ranked by how ready they are for this job.</p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-3">
      <p className="text-sm text-slate">
        {apps.length} applicant{apps.length === 1 ? "" : "s"} · best match first, whether they applied themselves or were auto-matched
      </p>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {apps.map((a, i) => {
        const open = openId === a.id;
        return (
          <article key={a.id} className="glass-sheet p-5">
            <button type="button" className="focus-ring flex w-full items-center gap-4 rounded-2xl text-left" onClick={() => setOpenId(open ? null : a.id)} aria-expanded={open}>
              <span className="w-6 text-sm text-slate-light">{i + 1}</span>
              <span className="flex-1">
                <span className="font-display text-lg font-semibold">{a.first_name} {a.surname}</span>
                <span className="ml-2 text-xs text-slate">
                  {a.source === "auto" ? (
                    <span className="mr-2 rounded-full bg-jacaranda/15 px-2 py-0.5 font-medium text-jacaranda-dark" title="Sirius sent this CV because it cleared your auto-apply bar">Auto-matched</span>
                  ) : (
                    <span className="mr-2 rounded-full bg-sky-400/15 px-2 py-0.5 font-medium text-sky-200" title="This person applied themselves">Applied themselves</span>
                  )}
                  {a.status !== "new" && <span className="rounded-full bg-ink/[0.06] px-2 py-0.5">{STATUS_LABEL[a.status]}</span>}
                </span>
              </span>
              <span className="font-display text-2xl font-semibold">{a.score}%</span>
            </button>

            {open && (
              <div className="mt-4 border-t border-line pt-4">
                <p className="text-sm font-medium">Why {a.first_name} is {a.score}% ready</p>
                <ul className="mt-2 space-y-2">
                  {a.breakdown.slice(0, 8).map((s) => (
                    <li key={s.slug}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{s.name}</span>
                        <span className="text-slate">{s.present ? `${s.score_percent}%` : "not on CV"}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                        <div className={`h-full rounded-full ${bandColour(s.score_percent)}`} style={{ width: `${s.present ? s.score_percent : 0}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn-glass glass" onClick={() => setStatus(a.id, "shortlisted")} disabled={a.status === "shortlisted"}>Shortlist</button>
                  <Link href={`/messages?c=${a.id}`} className="btn-glass glass">Message</Link>
                  <button type="button" className="btn-glass glass" onClick={() => setContactOpen(contactOpen === a.id ? null : a.id)}>Contact details</button>
                  <button type="button" className="btn-glass glass" onClick={() => setStatus(a.id, "not_a_fit")} disabled={a.status === "not_a_fit"}>Not a fit</button>
                  <button type="button" className="btn-primary" onClick={() => setStatus(a.id, "hired")} disabled={a.status === "hired"}>Hired</button>
                  <button type="button" className="btn-glass" onClick={() => setCvOpen(cvOpen === a.id ? null : a.id)}>{cvOpen === a.id ? "Hide CV" : "View CV"}</button>
                </div>

                {contactOpen === a.id && (
                  <p className="mt-3 rounded-2xl bg-ink/[0.04] p-4 text-sm">
                    <a className="underline" href={`mailto:${a.email}`}>{a.email}</a>
                    {a.phone && <> · <a className="underline" href={`tel:${a.phone}`}>{a.phone}</a></>}
                  </p>
                )}
                {cvOpen === a.id && (
                  <pre className="mt-3 max-h-96 overflow-auto overscroll-contain whitespace-pre-wrap rounded-2xl bg-white/[0.08] p-4 font-body text-sm">{a.cv_text || "The CV text couldn't be read."}</pre>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
