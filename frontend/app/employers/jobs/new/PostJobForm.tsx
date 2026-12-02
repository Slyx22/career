"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { CareerSuggestion, JobType, Organisation } from "@/lib/jobs";
import { formatLocation, parseLocation } from "@/lib/locations";
import { LocationPicker } from "./LocationPicker";
import { ApplyMethod } from "./ApplyMethod";
import { JobDetailsFields, WorkSettingPicker, type SectionKey } from "./JobDetailsFields";
import { smoothNavigate } from "@/lib/navigate";

type Meta = { families: string[]; job_types: { key: JobType; label: string; bar: number }[]; auto_apply_cap: number };
const URL_RE = /^[^\s@/]+\.[^\s@]{2,}/;
type Provider = { key: string; name: string };

const field = "glass-field px-4 py-3 text-[15px]";
const label = "mb-1.5 block text-sm font-medium";

export function PostJobForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Step 1
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [fromOrg, setFromOrg] = useState(false);
  const [province, setProvince] = useState("");
  const [town, setTown] = useState("");
  const location = formatLocation(town, province);
  const [jobType, setJobType] = useState<JobType>("entry");
  const [workSetting, setWorkSetting] = useState("");
  // Step 2: the job itself
  const [sections, setSections] = useState<Partial<Record<SectionKey, string>>>({});
  const [employmentTypes, setEmploymentTypes] = useState<string[]>([]);
  const [payMode, setPayMode] = useState<"exact" | "range">("exact");
  const [payMin, setPayMin] = useState("");
  const [payMax, setPayMax] = useState("");
  const [payPeriod, setPayPeriod] = useState("month");
  const [benefits, setBenefits] = useState<string[]>([]);
  // Step 4: how people apply
  const [applyMode, setApplyMode] = useState<"sirius" | "external">("sirius");
  const [applyUrl, setApplyUrl] = useState("");
  const [closesOn, setClosesOn] = useState("");

  // Step 2
  const [suggestions, setSuggestions] = useState<CareerSuggestion[]>([]);
  const [careerSlug, setCareerSlug] = useState("");
  const [family, setFamily] = useState("");
  const [editingFamily, setEditingFamily] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [providers, setProviders] = useState<{ top: Provider[]; all: Provider[] }>({ top: [], all: [] });
  const [certs, setCerts] = useState<string[]>([]);
  const [certQuery, setCertQuery] = useState("");

  // Step 3
  const [bar, setBar] = useState(50);
  const [open, setOpen] = useState<"" | "what" | "why" | "trust">("");

  // Fill in the organisation saved from their first job.
  useEffect(() => {
    fetch("/api/me/organisation", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((org: Organisation | null) => {
        if (!org?.saved) return;
        const place = parseLocation(org.location);
        setCompany((c) => c || org.company);
        setWebsite((w) => w || org.website.replace(/^https?:\/\//, ""));
        setProvince((p) => p || place.province);
        setTown((t) => t || place.town);
        setFromOrg(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/jobs/lookup?kind=meta").then((r) => r.json()).then(setMeta).catch(() => {});
    fetch("/api/jobs/lookup?kind=certifications").then((r) => r.json()).then(setProviders).catch(() => {});
  }, []);

  // Each step starts at the top.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const typeInfo = meta?.job_types.find((t) => t.key === jobType);
  const recommended = typeInfo?.bar ?? 50;

  function toStep2() {
    setError("");
    if (!title.trim() || !company.trim()) {
      setError("Fill in the job title and company.");
      return;
    }
    if (website.trim() && !URL_RE.test(website.trim())) {
      setError("That website doesn't look right. Try something like kopano.co.za.");
      return;
    }
    setStep(2);
  }

  async function toStep3() {
    setError("");
    if (!sections.duties?.trim()) {
      setError("Say what the person will do in \u201cWhat you'll do\u201d.");
      return;
    }
    if (payMode === "range" && payMax && !payMin) {
      setError("Add the lowest pay too, or switch to one amount.");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`/api/jobs/lookup?kind=suggest&title=${encodeURIComponent(title)}`);
      const d = await r.json();
      const list: CareerSuggestion[] = d.suggestions || [];
      setSuggestions(list);
      if (list[0] && !careerSlug) pickCareer(list[0]);
      setStep(3);
    } catch {
      setError("Couldn't reach Sirius. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function pickCareer(c: CareerSuggestion) {
    setCareerSlug(c.slug);
    setFamily(c.family);
    setSkills(c.skills.slice(0, 6));
  }

  function toStep4() {
    setError("");
    if (!careerSlug) {
      setError("Pick the role this job is closest to.");
      return;
    }
    setBar(recommended);
    setStep(4);
  }

  async function submit() {
    setError("");
    if (applyMode === "external" && !URL_RE.test(applyUrl.trim())) {
      setError("Add the link where people apply on your site, or choose \u201cOn Sirius\u201d.");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title, company, location, website,
          sections,
          work_setting: workSetting || null,
          employment_types: employmentTypes,
          pay_min: payMin || null,
          pay_max: payMode === "range" ? payMax || null : null,
          pay_period: payMin || payMax ? payPeriod : null,
          benefits,
          apply_url: applyMode === "external" ? applyUrl.trim() : null,
          job_type: jobType,
          closes_on: closesOn || null,
          career_slug: careerSlug,
          family,
          skills,
          certifications: certs,
          auto_apply_bar: bar,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not post the job.");
      smoothNavigate(router, `/employers/jobs/${d.id}?posted=1`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not post the job.");
      setBusy(false);
    }
  }

  const searchResults = useMemo(() => {
    const q = certQuery.trim().toLowerCase();
    if (!q) return [];
    const topKeys = new Set(providers.top.map((p) => p.key));
    return providers.all.filter((p) => !topKeys.has(p.key) && p.name.toLowerCase().includes(q));
  }, [certQuery, providers]);

  const toggleCert = (key: string) => setCerts((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));

  return (
    <div className="glass-sheet mx-auto max-w-2xl p-5 sm:p-7">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-light">Post a job · step {step} of 4</p>

      {step === 1 && (
        <div className="mt-4 space-y-4">
          <div>
            <label className={label} htmlFor="title">Job title</label>
            <input id="title" className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Junior data analyst" />
          </div>
          {fromOrg && (
            <p className="rounded-2xl bg-white/[0.05] px-3.5 py-2.5 text-sm text-slate">
              Company, website and location are filled in from{" "}
              <Link href="/employers/jobs#organisation" className="font-medium text-ink underline-offset-2 hover:underline">
                your organisation
              </Link>
              . Changes here only affect this job.
            </p>
          )}
          <div>
            <label className={label} htmlFor="company">Company</label>
            <input id="company" className={field} value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="website">
              Website <span className="font-normal text-slate">optional</span>
            </label>
            <div className="glass-field flex items-center gap-1 px-4 py-3 text-[15px]">
              <span className="text-slate-light">https://</span>
              <input
                id="website"
                className="w-full bg-transparent outline-none placeholder:text-slate-light"
                value={website}
                onChange={(e) => setWebsite(e.target.value.replace(/^https?:\/\//i, ""))}
                placeholder="kopano.co.za"
                inputMode="url"
                autoComplete="url"
              />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate">
              <span className="font-medium text-ink">Recommended.</span> Job seekers check who they&apos;re applying to.
              A website shows you&apos;re a real company, so more good people apply.
            </p>
          </div>
          <LocationPicker
            province={province}
            town={town}
            onChange={(v) => {
              setProvince(v.province);
              setTown(v.town);
            }}
          />
          <WorkSettingPicker value={workSetting} onChange={setWorkSetting} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="type">Level</label>
              <select id="type" className={field} value={jobType} onChange={(e) => setJobType(e.target.value as JobType)}>
                {(meta?.job_types || []).map((t) => (
                  <option key={t.key} value={t.key}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="closes">Closes <span className="font-normal text-slate">optional</span></label>
              <input id="closes" type="date" className={field} value={closesOn} onChange={(e) => setClosesOn(e.target.value)} />
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <JobDetailsFields
          sections={sections}
          setSection={(k, v) => setSections((x) => ({ ...x, [k]: v }))}
          employmentTypes={employmentTypes}
          setEmploymentTypes={setEmploymentTypes}
          payMode={payMode}
          setPayMode={setPayMode}
          payMin={payMin}
          setPayMin={setPayMin}
          payMax={payMax}
          setPayMax={setPayMax}
          payPeriod={payPeriod}
          setPayPeriod={setPayPeriod}
          benefits={benefits}
          setBenefits={setBenefits}
        />
      )}

      {step === 3 && (
        <div className="mt-4 space-y-6">
          <div>
            <h2 className="font-display text-lg font-semibold">Closest role</h2>
            <p className="text-sm text-slate">Sirius scores applicants against this role&apos;s skills.</p>
            <div className="mt-3 space-y-2">
              {suggestions.length === 0 && (
                <p className="text-sm text-slate">No close match for &ldquo;{title}&rdquo;. Go back and try a more common job title.</p>
              )}
              {suggestions.map((c) => (
                <label key={c.slug} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${careerSlug === c.slug ? "border-jacaranda bg-white/[0.08]" : "border-line"}`}>
                  <input type="radio" name="career" checked={careerSlug === c.slug} onChange={() => pickCareer(c)} />
                  <span className="font-medium">{c.name}</span>
                  <span className="ml-auto text-xs text-slate">{c.family}</span>
                </label>
              ))}
            </div>
          </div>

          {careerSlug && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-medium text-emerald-300">Filed under: {family}</span>
              {!editingFamily ? (
                <button type="button" className="text-slate underline" onClick={() => setEditingFamily(true)}>Change</button>
              ) : (
                <select className="glass-field w-auto px-3 py-1.5 text-sm" value={family} onChange={(e) => { setFamily(e.target.value); setEditingFamily(false); }}>
                  {(meta?.families || []).map((f) => <option key={f}>{f}</option>)}
                </select>
              )}
            </div>
          )}

          <div>
            <h2 className="font-display text-lg font-semibold">Key skills</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {skills.map((s) => (
                <span key={s} className="inline-flex items-center gap-1 rounded-full bg-ink/[0.06] px-3 py-1 text-sm">
                  {s}
                  <button type="button" aria-label={`Remove ${s}`} className="text-slate hover:text-ink" onClick={() => setSkills(skills.filter((x) => x !== s))}>×</button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input className={`${field} py-2`} value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="Add a skill" />
              <button type="button" className="btn-glass glass" onClick={() => { const s = newSkill.trim(); if (s && !skills.includes(s)) setSkills([...skills, s]); setNewSkill(""); }}>Add</button>
            </div>
          </div>

          <div className="border-t border-line pt-5">
            <h2 className="font-display text-lg font-semibold">Which online certifications do you trust?</h2>
            <p className="text-sm text-slate">Optional. Helps us guide applicants to the courses you value.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {providers.top.map((p) => (
                <label key={p.key} className="flex cursor-pointer items-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-sm">
                  <input type="checkbox" checked={certs.includes(p.key)} onChange={() => toggleCert(p.key)} />
                  {p.name}
                </label>
              ))}
            </div>
            <input className={`${field} mt-3 py-2`} value={certQuery} onChange={(e) => setCertQuery(e.target.value)} placeholder="Search: Cisco, CompTIA, HubSpot Academy" aria-label="Search certifications" />
            {searchResults.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {searchResults.map((p) => (
                  <button type="button" key={p.key} onClick={() => { toggleCert(p.key); setCertQuery(""); }} className="rounded-full border border-line px-3 py-1 text-sm hover:border-jacaranda">
                    + {p.name}
                  </button>
                ))}
              </div>
            )}
            {certs.length > 0 && (
              <p className="mt-2 text-sm text-slate">
                Selected: {certs.map((k) => providers.all.find((p) => p.key === k)?.name).join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="mt-4 space-y-5">
          <ApplyMethod mode={applyMode} setMode={setApplyMode} url={applyUrl} setUrl={setApplyUrl} cap={meta?.auto_apply_cap ?? 20} />
          {applyMode === "sirius" && (<>
          <h2 className="border-t border-line pt-5 font-display text-lg font-semibold">Who reaches you</h2>
          <div className="space-y-2 text-sm">
            <div className="rounded-2xl bg-ink/[0.04] p-4">
              <span className="font-medium">Manual applications</span>
              <span className="text-slate"> · everyone who applies themselves reaches you, ranked by score. No bar.</span>
            </div>
            <div className="rounded-2xl bg-emerald-500/15 p-4 text-emerald-200">
              <span className="font-medium">Auto-apply</span>
              <span> · only evaluated candidates above your bar, at most {meta?.auto_apply_cap ?? 20} per job.</span>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">Your auto-apply bar</span>
              <div className="flex flex-wrap gap-2 text-sm">
                <button type="button" className="rounded-full border border-line px-3 py-1" onClick={() => setOpen(open === "what" ? "" : "what")}>What&apos;s this?</button>
                <button type="button" className="rounded-full border border-line px-3 py-1" onClick={() => setOpen(open === "trust" ? "" : "trust")}>Why trust auto-apply?</button>
              </div>
            </div>

            {open === "what" && (
              <div className="mt-3 rounded-2xl bg-ink/[0.04] p-4 text-sm text-slate">
                <p>The bar is the lowest readiness score an auto-applicant needs to reach you. Every CV is scored out of 100 against this job.</p>
                <p className="mt-2">Example: Pearl scored <span className="font-medium text-ink">72%</span>. With a {bar}% bar, she {72 >= bar ? "reaches you" : "doesn't reach you, and gets steps to improve instead"}.</p>
                <div className="relative mt-3 h-6">
                  <div className="absolute inset-x-0 top-2.5 h-1.5 rounded-full bg-ink/10" />
                  <div className="absolute top-0 h-6 border-l-2 border-dashed border-red-500" style={{ left: `${bar}%` }} />
                  <div className="absolute top-1 h-4 w-4 -translate-x-1/2 rounded-full bg-emerald-600" style={{ left: "72%" }} />
                </div>
              </div>
            )}

            {open === "trust" && (
              <ul className="mt-3 space-y-2 rounded-2xl bg-ink/[0.04] p-4 text-sm text-slate">
                <li><span className="font-medium text-ink">Finds people who didn&apos;t see your post.</span> As Sirius grows, auto-apply brings you evaluated candidates who weren&apos;t searching today.</li>
                <li><span className="font-medium text-ink">Every one is evaluated.</span> No one can auto-apply without a full CV evaluation.</li>
                <li><span className="font-medium text-ink">You choose who gets in.</span> Nobody below your bar reaches your inbox.</li>
                <li><span className="font-medium text-ink">No flooding.</span> At most {meta?.auto_apply_cap ?? 20} auto-applicants per job, labelled &ldquo;Auto-matched&rdquo;.</li>
              </ul>
            )}

            <div className="mt-4 flex items-center gap-4">
              <input type="range" min={20} max={95} step={5} value={bar} onChange={(e) => setBar(Number(e.target.value))} className="flex-1 accent-jacaranda" aria-label="Auto-apply bar" />
              <span className="w-12 text-right font-display text-lg font-semibold">{bar}%</span>
            </div>
            <p className="mt-1 text-sm text-slate">
              Recommended for {typeInfo?.label.toLowerCase() || "this job"}s: {recommended}%.{" "}
              <button type="button" className="underline" onClick={() => setOpen(open === "why" ? "" : "why")}>Why {recommended}%?</button>
            </p>
            {open === "why" && (
              <p className="mt-2 rounded-2xl bg-ink/[0.04] p-4 text-sm text-slate">
                This is our starting point for {typeInfo?.label.toLowerCase() || "this kind of job"}s. It lets in people with the core skills, even if they still have gaps you could train. As more people apply for jobs like this on Sirius, it will be based on real applicant scores.
              </p>
            )}
          </div>
          </>)}
        </div>
      )}

      {error && <p role="alert" className="mt-4 text-sm text-rose-300">{error}</p>}

      <div className="mt-6 flex items-center justify-between gap-3">
        {step > 1 ? (
          <button type="button" className="btn-glass" onClick={() => setStep(step - 1)} disabled={busy}>Back</button>
        ) : <span />}
        {step === 1 && <button type="button" className="btn-primary" onClick={toStep2}>Next</button>}
        {step === 2 && <button type="button" className="btn-primary" onClick={toStep3} disabled={busy}>{busy ? "Finding the role…" : "Next"}</button>}
        {step === 3 && (
          <div className="flex gap-2">
            {certs.length === 0 && <button type="button" className="btn-glass" onClick={toStep4}>Skip</button>}
            <button type="button" className="btn-primary" onClick={toStep4}>Continue</button>
          </div>
        )}
        {step === 4 && <button type="button" className="btn-primary" onClick={submit} disabled={busy}>{busy ? "Posting…" : "Post job"}</button>}
      </div>
    </div>
  );
}
