"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { timeAgo, type AutoApplyStatus, type MatchReason, type MyApplication } from "@/lib/jobs";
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

const REASON_ICON: Record<MatchReason["kind"], React.ReactNode> = {
  location: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  industry: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>,
  skills: <path d="m5 12 4 4 10-10" />,
  education: <><path d="m3 9 9-5 9 5-9 5-9-5z" /><path d="M7 11v5c0 1 2 3 5 3s5-2 5-3v-5" /></>,
};

/** "Why this job?": what auto-apply matched, location first. */
function WhyThisJob({ app }: { app: MyApplication }) {
  const [open, setOpen] = useState(false);
  const reasons = app.match_reasons || [];
  if (!reasons.length) return null;
  return (
    <div className="mt-4">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="rounded-full bg-jacaranda/20 px-3.5 py-1.5 text-sm font-medium text-jacaranda-dark hover:bg-jacaranda/30">
        {open ? "Hide why" : "Why this job?"}
      </button>
      {open && (
        <div className="mt-3 space-y-3 rounded-2xl bg-white/[0.05] p-4">
          {reasons.map((r) => (
            <div key={r.kind} className="flex gap-3">
              <span className="mt-0.5 text-emerald-300" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {REASON_ICON[r.kind]}
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{r.title}</p>
                <p className="text-sm text-slate">{r.detail}</p>
                {r.items && r.items.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {r.items.map((it) => (
                      <span key={it} className="rounded-lg bg-white/[0.07] px-2 py-0.5 text-xs text-ink">{it}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          <Link href={`/results/${app.analysis_id}`} className="inline-block text-sm font-medium text-jacaranda-dark hover:underline">
            See the full evaluation for this job →
          </Link>
        </div>
      )}
    </div>
  );
}

/** Top of the Auto-applied tab: is it on, and where to change it. */
function AutoApplySummary() {
  const [s, setS] = useState<AutoApplyStatus | null>(null);
  useEffect(() => {
    fetch("/api/me/auto-apply", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(setS)
      .catch(() => {});
  }, []);
  if (!s) return null;
  const where = [...s.provinces, ...(s.remote ? ["Remote"] : [])].join(", ");
  return (
    <div className="glass-sheet mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="text-sm">
        <p className="font-medium text-ink">
          <span className={`mr-2 inline-block h-2 w-2 rounded-full ${s.ready ? "bg-emerald-400" : "bg-slate-light"}`} aria-hidden="true" />
          Auto-apply is {s.ready ? "on" : "off"}
        </p>
        <p className="text-slate">
          {s.ready
            ? `${s.families.join(", ")} · ${where || "no places chosen"}`
            : "Switch it on to have Sirius apply for you, only where you clear the employer's bar."}
        </p>
      </div>
      <Link href="/auto-apply" className="btn-glass glass">{s.ready ? "Settings" : "Set up auto-apply"}</Link>
    </div>
  );
}

export function MyApplications() {
  const [apps, setApps] = useState<MyApplication[] | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [tab, setTab] = useState<Tab>("manual");

  // Notifications about auto-apply open this page on the Auto-applied tab.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "auto") setTab("auto");
  }, []);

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

      {tab === "auto" && <AutoApplySummary />}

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
            {a.source === "auto" && <WhyThisJob app={a} />}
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
