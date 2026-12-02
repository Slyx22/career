"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { JobType, PublicJob } from "@/lib/jobs";
import { PROVINCES, placeLabel } from "@/lib/locations";

const TYPE_CHIPS: { key: JobType; label: string }[] = [
  { key: "learnership", label: "Learnership" },
  { key: "internship", label: "Internship" },
  { key: "graduate", label: "Graduate job" },
  { key: "entry", label: "Entry-level" },
  { key: "experienced", label: "Experienced" },
];

function closesLabel(d: string | null) {
  if (!d) return null;
  const days = Math.ceil((new Date(d + "T23:59:59").getTime() - Date.now()) / 864e5);
  if (days < 0) return null;
  return days === 0 ? "Closes today" : `Closing in ${days} day${days === 1 ? "" : "s"}`;
}

export function JobSearch() {
  const [families, setFamilies] = useState<string[]>([]);
  const [family, setFamily] = useState("");
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [jobType, setJobType] = useState<JobType | "">("");
  const [jobs, setJobs] = useState<PublicJob[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/jobs/lookup?kind=meta").then((r) => r.json()).then((d) => setFamilies(d.families || [])).catch(() => {});
  }, []);

  const search = useCallback(async () => {
    setError("");
    setLoading(true);
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (family) p.set("family", family);
    if (jobType) p.set("job_type", jobType);
    if (location) p.set("location", location);
    if (remoteOnly) p.set("work_setting", "remote");
    try {
      const r = await fetch(`/api/jobs?${p}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setJobs(d.jobs);
      setSelected((s) => (d.jobs.some((j: PublicJob) => j.id === s) ? s : d.jobs[0]?.id ?? null));
    } catch {
      setError("Couldn't load jobs. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }, [q, family, jobType, location, remoteOnly]);

  useEffect(() => {
    const t = setTimeout(search, 250);
    return () => clearTimeout(t);
  }, [search]);

  const job = jobs?.find((j) => j.id === selected) || null;

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="glass-field flex items-center gap-3 px-4 py-3">
          <span className="shrink-0 text-sm font-medium">My field</span>
          <select className="w-full bg-transparent text-sm text-slate outline-none" value={family} onChange={(e) => setFamily(e.target.value)}>
            <option value="">All fields</option>
            {families.map((f) => <option key={f}>{f}</option>)}
          </select>
        </label>
        <label className="glass-field flex items-center gap-3 px-4 py-3">
          <span className="shrink-0 text-sm font-medium">Looking for</span>
          <input className="w-full bg-transparent text-sm outline-none" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job titles or keywords" />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          className="glass-field w-auto rounded-full py-1.5 pl-4 pr-8 text-sm"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          aria-label="Province"
        >
          <option value="">All provinces</option>
          {PROVINCES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <button
          type="button"
          aria-pressed={remoteOnly}
          onClick={() => setRemoteOnly(!remoteOnly)}
          className={`rounded-full border px-4 py-1.5 text-sm ${remoteOnly ? "border-jacaranda bg-jacaranda/10 text-jacaranda-dark" : "border-line text-slate"}`}
        >
          Remote
        </button>
        {TYPE_CHIPS.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setJobType(jobType === c.key ? "" : c.key)}
            className={`rounded-full border px-4 py-1.5 text-sm ${jobType === c.key ? "border-jacaranda bg-jacaranda/10 text-jacaranda-dark" : "border-line text-slate"}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 text-sm text-rose-300">{error}</p>}
      <p className="mt-5 h-5 text-sm text-slate" aria-live="polite">
        {jobs === null ? "Loading jobs…" : loading ? "Updating…" : `${jobs.length} job${jobs.length === 1 ? "" : "s"}`}
      </p>

      {jobs === null && !error && (
        <div className="mt-3 grid gap-4 md:grid-cols-[300px_minmax(0,1fr)]" aria-hidden="true">
          <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-28" />)}</div>
          <div className="skeleton hidden h-80 md:block" />
        </div>
      )}

      {jobs && jobs.length === 0 && !loading && !error && (
        <div className="glass-sheet mt-3 p-6 text-center">
          <p className="font-display text-lg font-semibold">
            {q || family || jobType || location || remoteOnly ? "No jobs match these filters" : "No jobs posted yet"}
          </p>
          <p className="mt-1 text-sm text-slate">
            {q || family || jobType || location || remoteOnly
              ? "Try another filter, or clear them to see every job."
              : "New jobs are added as employers join. Meanwhile, share your certificate so employers can find you."}
          </p>
          {(q || family || jobType || location || remoteOnly) ? (
            <button type="button" className="btn-glass glass mt-4" onClick={() => { setQ(""); setFamily(""); setJobType(""); setLocation(""); }}>
              Clear filters
            </button>
          ) : (
            <Link href="/dashboard" className="btn-glass glass mt-4">My certificates</Link>
          )}
        </div>
      )}

      {jobs && jobs.length > 0 && (
        <div className={`mt-3 grid gap-4 transition-opacity md:grid-cols-[300px_minmax(0,1fr)] ${loading ? "opacity-60" : ""}`}>
          <ul className="space-y-3">
            {jobs.map((j) => (
              <li key={j.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelected(j.id);
                    // Phones: the details sit under the list, so bring them into view.
                    if (window.matchMedia("(max-width: 767px)").matches) {
                      setTimeout(() => document.getElementById("job-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
                    }
                  }}
                  className={`glass-sheet focus-ring block w-full p-4 text-left ${selected === j.id ? "ring-2 ring-ink" : ""}`}
                  aria-current={selected === j.id}
                >
                  <span className="block text-xs text-slate">{j.company}</span>
                  <span className="mt-1 block font-display text-[17px] font-semibold leading-snug">{j.title}</span>
                  <span className="mt-1 block text-sm text-slate">
                    {j.work_setting === "remote" ? "Remote" : placeLabel(j.location)}
                  </span>
                  {j.salary && <span className="mt-1 block text-sm font-medium text-ink">{j.salary}</span>}
                  <span className="mt-2 flex flex-wrap gap-1.5 text-xs">
                    {closesLabel(j.closes_on) && <span className="rounded-full bg-sky-400/15 px-2.5 py-1 text-sky-200">{closesLabel(j.closes_on)}</span>}
                    <span className="rounded-full bg-ink/[0.06] px-2.5 py-1 text-slate">{j.job_type_label}</span>
                    {(j.employment_types || []).slice(0, 2).map((t) => (
                      <span key={t} className="rounded-full bg-ink/[0.06] px-2.5 py-1 text-slate">{t}</span>
                    ))}
                    {j.work_setting === "hybrid" && (
                      <span className="rounded-full bg-jacaranda/20 px-2.5 py-1 text-jacaranda-dark">{j.work_setting_label}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {job && <JobDetail job={job} />}
        </div>
      )}
    </div>
  );
}

function DetailRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 text-slate" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {icon}
        </svg>
      </span>
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">{children}</div>
      </div>
    </div>
  );
}

const pill = "rounded-lg bg-white/[0.07] px-2.5 py-1 text-sm text-ink";

function JobDetail({ job }: { job: PublicJob }) {
  const [applying, setApplying] = useState(false);
  useEffect(() => setApplying(false), [job.id]);
  const types = [...(job.employment_types || []), job.job_type_label].filter(Boolean);
  const place = job.work_setting === "remote" ? (job.location ? `Remote · ${job.location}` : "Remote") : placeLabel(job.location);
  return (
    <article id="job-detail" className="glass-sheet scroll-mt-24 p-5 sm:p-7 md:sticky md:top-24 md:max-h-[calc(100vh-7rem)] md:self-start md:overflow-y-auto">
      <h2 className="font-display text-2xl font-semibold leading-tight">{job.title}</h2>
      <p className="mt-1 text-sm text-slate">
        {job.company}
        {job.website && (
          <>
            {" · "}
            <a href={job.website} target="_blank" rel="noopener noreferrer nofollow" className="text-jacaranda-dark underline-offset-2 hover:underline">
              {job.website.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗
            </a>
          </>
        )}
      </p>
      <p className="text-sm text-slate">
        {place}
        {job.work_setting && job.work_setting !== "remote" && job.work_setting_label ? ` · ${job.work_setting_label}` : ""}
      </p>
      {job.salary && <p className="mt-1 text-sm font-medium text-ink">{job.salary}</p>}

      {!applying && (
        <div className="mt-4">
          {job.apply_url ? (
            <>
              <a href={job.apply_url} target="_blank" rel="noopener noreferrer nofollow" className="btn-primary inline-flex items-center gap-1.5">
                Apply on company site
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M7 17 17 7M9 7h8v8" />
                </svg>
              </a>
              <p className="mt-2 text-xs text-slate-light">Opens {job.company}&apos;s own site. Your Sirius score isn&apos;t sent with it.</p>
            </>
          ) : (
            <button type="button" className="btn-primary" onClick={() => setApplying(true)}>Apply on Sirius</button>
          )}
        </div>
      )}
      {applying ? (
        <ApplyForm job={job} onCancel={() => setApplying(false)} />
      ) : (
        <>
          <div className="mt-6 space-y-4 border-t border-line pt-5">
            <h3 className="font-display text-lg font-semibold">Job details</h3>
            {job.salary && (
              <DetailRow label="Pay" icon={<><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>}>
                <span className={pill}>{job.salary}</span>
              </DetailRow>
            )}
            {types.length > 0 && (
              <DetailRow label="Job type" icon={<><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>}>
                {types.map((t) => <span key={t} className={pill}>{t}</span>)}
              </DetailRow>
            )}
            <DetailRow label="Location" icon={<><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>}>
              {(job.location || job.work_setting !== "remote") && <span className={pill}>{placeLabel(job.location)}</span>}
              {job.work_setting_label && <span className={pill}>{job.work_setting_label}</span>}
            </DetailRow>
            {job.closes_on && (
              <DetailRow label="Closes" icon={<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>}>
                <span className={pill}>{new Date(job.closes_on).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" })}</span>
              </DetailRow>
            )}
          </div>

          {(job.benefits?.length ?? 0) > 0 && (
            <div className="mt-6 border-t border-line pt-5">
              <h3 className="font-display text-lg font-semibold">Benefits</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {job.benefits!.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm">
                    <span className="mt-0.5 text-emerald-300" aria-hidden="true">✓</span>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {job.skills.length > 0 && (
            <div className="mt-6 border-t border-line pt-5">
              <h3 className="font-display text-lg font-semibold">Skills this job looks for</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {job.skills.map((s) => <span key={s} className="rounded-full bg-ink/[0.06] px-3 py-1 text-sm">{s}</span>)}
              </div>
            </div>
          )}

          <div className="mt-6 border-t border-line pt-5">
            <h3 className="font-display text-lg font-semibold">Full job description</h3>
            {job.sections && job.sections.length > 0 ? (
              <div className="mt-3 space-y-5">
                {job.sections.map((sec) => (
                  <div key={sec.key}>
                    <h4 className="text-sm font-semibold text-ink">{sec.title}</h4>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate">{sec.text}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate">{job.description}</p>
            )}
          </div>
        </>
      )}
    </article>
  );
}

type ApplyResult = { applied: boolean; analysis_id?: string; message?: string; next_steps?: string[] };

function ApplyForm({ job, onCancel }: { job: PublicJob; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ApplyResult | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/me/notifications").then((r) => setSignedIn(r.ok)).catch(() => setSignedIn(null));
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    if (!(form.get("file") as File)?.size) {
      setError("Add your CV.");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`/api/jobs/${job.id}/apply`, { method: "POST", body: form });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setResult(d);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't send your application.");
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

  const f = "glass-field px-3 py-2.5 text-sm";
  return (
    <form onSubmit={submit} className="mt-5 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="first_name" required className={f} placeholder="First name" aria-label="First name" />
        <input name="surname" required className={f} placeholder="Surname" aria-label="Surname" />
        <input name="email" type="email" required className={f} placeholder="name@example.com" aria-label="Email" />
        <input name="phone" className={f} placeholder="Phone (optional)" aria-label="Phone" />
      </div>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Your CV</span>
        <input name="file" type="file" accept=".pdf,.doc,.docx,.rtf,.txt" className="text-sm" />
      </label>
      {signedIn === false && (
        <p className="rounded-2xl bg-white/[0.06] p-3 text-sm text-slate">
          <span className="font-medium text-ink">Sign in first to get updates.</span> Signed-in applicants are told when the
          employer reviews, shortlists or hires them. Use the account button at the top right.
        </p>
      )}
      <label className="flex items-start gap-2 text-sm text-slate">
        <input type="checkbox" name="consent" value="yes" required className="mt-1" />
        <span>
          Share my CV, readiness score and contact details with {job.company}. See the <Link href="/privacy" className="underline">Privacy Policy</Link>.
        </span>
      </label>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Scoring and sending…" : "Send application"}</button>
        <button type="button" className="btn-glass" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
