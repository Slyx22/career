"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { timeAgo, type MyApplication } from "@/lib/jobs";
import { placeLabel } from "@/lib/locations";

type Tab = "manual" | "auto";

// Where an application has got to, Indeed-style.
function steps(a: MyApplication) {
  const outcome =
    a.status === "hired" ? { label: "Hired", tone: "good" } :
    a.status === "not_a_fit" ? { label: "Not this time", tone: "muted" } :
    a.status === "shortlisted" ? { label: "Shortlisted", tone: "good" } :
    null;
  return [
    { label: a.source === "auto" ? "Auto-applied" : "Applied", done: true, tone: "good" },
    { label: "Reviewed", done: Boolean(a.viewed_at) || a.status !== "new", tone: "good" },
    outcome ? { ...outcome, done: true } : { label: "Decision", done: false, tone: "good" },
  ];
}

export function MyApplications() {
  const [apps, setApps] = useState<MyApplication[] | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [tab, setTab] = useState<Tab>("manual");

  useEffect(() => {
    fetch("/api/me/applications", { cache: "no-store" })
      .then(async (r) => {
        if (r.status === 401) return setSignedOut(true);
        const d = await r.json();
        setApps(d.applications || []);
      })
      .catch(() => setApps([]));
  }, []);

  if (signedOut) {
    return (
      <div className="glass-sheet mt-5 p-6 text-center">
        <p className="font-display text-lg font-semibold">Sign in to follow your applications</p>
        <p className="mt-1 text-sm text-slate">Use the account button at the top right. Applications you send while signed in show up here, with every update from the employer.</p>
      </div>
    );
  }
  if (!apps) return <div className="skeleton mt-5 h-40" />;

  const counts = { manual: apps.filter((a) => a.source === "manual").length, auto: apps.filter((a) => a.source === "auto").length };
  const list = apps.filter((a) => a.source === tab);

  return (
    <div className="mt-5">
      <div className="inline-grid grid-cols-2 gap-1 rounded-full bg-white/[0.06] p-1 text-sm" role="tablist">
        {([["manual", "You applied"], ["auto", "Auto-applied"]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            className={`rounded-full px-4 py-1.5 font-medium ${tab === key ? "lens text-ink" : "text-slate"}`}>
            {label} <span className="text-slate-light">{counts[key]}</span>
          </button>
        ))}
      </div>

      {list.length === 0 && (
        <div className="glass-sheet mt-4 p-6 text-center">
          <p className="text-sm text-slate">
            {tab === "auto"
              ? "Auto-apply hasn't sent your CV anywhere yet. Every job it applies for will be listed here."
              : "You haven't applied for anything yet."}
          </p>
          {tab === "manual" && <Link href="/jobs" className="btn-primary mt-4">Find jobs</Link>}
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {list.map((a) => (
          <li key={a.id} className="glass-sheet p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm text-slate">{a.company} · {placeLabel(a.location)}</p>
                <p className="font-display text-lg font-semibold">{a.job_title}</p>
              </div>
              <span className="text-xs text-slate-light">{a.source === "auto" ? "Auto-applied" : "Applied"} {timeAgo(a.created_at)}</span>
            </div>
            <ol className="mt-4 flex items-center gap-2 text-xs">
              {steps(a).map((s, i) => (
                <li key={s.label} className="flex flex-1 items-center gap-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.done ? (s.tone === "muted" ? "bg-slate" : "bg-emerald-400") : "bg-white/15"}`} />
                  <span className={s.done ? "text-ink" : "text-slate-light"}>{s.label}</span>
                  {i < 2 && <span className={`h-px flex-1 ${s.done ? "bg-emerald-400/50" : "bg-white/10"}`} />}
                </li>
              ))}
            </ol>
            {a.status === "not_a_fit" && (
              <p className="mt-4 rounded-2xl bg-white/[0.06] p-3 text-sm text-slate">
                {a.company} went with other applicants this time. That&apos;s not the end:{" "}
                <Link href={`/results/${a.analysis_id}`} className="font-medium text-ink underline">see the steps that would raise your score</Link>.
              </p>
            )}
            {a.status === "hired" && (
              <p className="mt-4 rounded-2xl bg-emerald-500/15 p-3 text-sm text-emerald-200">Congratulations! {a.company} hired you.</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
