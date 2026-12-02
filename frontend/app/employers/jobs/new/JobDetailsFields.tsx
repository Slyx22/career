"use client";

import { useState } from "react";

export type Option = { key: string; label: string };
export type SectionKey = "about" | "duties" | "requirements" | "nice_to_have" | "process";

export const SECTION_FIELDS: { key: SectionKey; title: string; hint: string; rows: number; required?: boolean }[] = [
  { key: "about", title: "About us", hint: "Who you are and what you do, in a few lines.", rows: 3 },
  { key: "duties", title: "What you'll do", hint: "The day-to-day work. One point per line works well.", rows: 5, required: true },
  { key: "requirements", title: "What you'll need", hint: "Skills, qualifications and experience you're looking for.", rows: 5 },
  { key: "nice_to_have", title: "Nice to have", hint: "Extras that help but aren't a must.", rows: 3 },
  { key: "process", title: "How we hire", hint: "The steps after someone applies, e.g. a short video, then an interview.", rows: 3 },
];

export const EMPLOYMENT_TYPES: Option[] = [
  { key: "permanent", label: "Permanent" },
  { key: "contract", label: "Contract" },
  { key: "fixed_term", label: "Fixed term" },
  { key: "temporary", label: "Temporary" },
  { key: "full_time", label: "Full-time" },
  { key: "part_time", label: "Part-time" },
];

export const WORK_SETTINGS: { key: string; label: string; hint: string }[] = [
  { key: "onsite", label: "On-site", hint: "At your workplace" },
  { key: "hybrid", label: "Hybrid", hint: "Some days at work, some at home" },
  { key: "remote", label: "Remote", hint: "From anywhere; shows in every province" },
];

export const PAY_PERIODS: Option[] = [
  { key: "hour", label: "per hour" },
  { key: "day", label: "per day" },
  { key: "week", label: "per week" },
  { key: "month", label: "per month" },
  { key: "year", label: "per year" },
];

const BENEFIT_IDEAS = [
  "Medical aid", "Pension / provident fund", "Paid leave", "Bonus", "Flexible hours",
  "Work from home", "Training and courses", "Transport allowance", "Meals", "Laptop provided",
  "Study assistance", "Parking",
];

const chip = (on: boolean) =>
  `rounded-full px-3.5 py-1.5 text-sm transition-colors ${
    on ? "bg-jacaranda/35 text-ink ring-1 ring-jacaranda/70" : "bg-white/[0.06] text-slate hover:bg-white/[0.1] hover:text-ink"
  }`;

const field = "glass-field px-4 py-3 text-[15px]";

/** Work setting chips: On-site, Hybrid or Remote (optional). */
export function WorkSettingPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <p className="text-sm font-medium">
        Where is the work done? <span className="font-normal text-slate">optional</span>
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-3" role="group" aria-label="Work setting">
        {WORK_SETTINGS.map((w) => {
          const on = value === w.key;
          return (
            <button
              key={w.key}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? "" : w.key)}
              className={`rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                on ? "bg-jacaranda/30 ring-1 ring-jacaranda/70" : "bg-white/[0.05] hover:bg-white/[0.09]"
              }`}
            >
              <span className="block text-sm font-medium text-ink">{w.label}</span>
              <span className="block text-xs text-slate">{w.hint}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Step 2: the description in guided sections, contract and pay, benefits. */
export function JobDetailsFields(props: {
  sections: Partial<Record<SectionKey, string>>;
  setSection: (k: SectionKey, v: string) => void;
  employmentTypes: string[];
  setEmploymentTypes: (v: string[]) => void;
  payMode: "exact" | "range";
  setPayMode: (v: "exact" | "range") => void;
  payMin: string;
  setPayMin: (v: string) => void;
  payMax: string;
  setPayMax: (v: string) => void;
  payPeriod: string;
  setPayPeriod: (v: string) => void;
  benefits: string[];
  setBenefits: (v: string[]) => void;
}) {
  const { sections, setSection, employmentTypes, setEmploymentTypes, benefits, setBenefits } = props;
  const [newBenefit, setNewBenefit] = useState("");
  const [showOptional, setShowOptional] = useState(
    Boolean(sections.nice_to_have || sections.process)
  );

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const addBenefit = () => {
    const b = newBenefit.trim();
    if (b && !benefits.includes(b)) setBenefits([...benefits, b]);
    setNewBenefit("");
  };
  const money = (v: string) => v.replace(/[^\d]/g, "").slice(0, 9);

  const shown = SECTION_FIELDS.filter((s) => showOptional || !["nice_to_have", "process"].includes(s.key));

  return (
    <div className="mt-4 space-y-7">
      <section>
        <h2 className="font-display text-lg font-semibold">Describe the job</h2>
        <p className="text-sm text-slate">Fill in the parts that fit. Only &ldquo;What you&apos;ll do&rdquo; is needed.</p>
        <div className="mt-3 space-y-4">
          {shown.map((s) => (
            <div key={s.key}>
              <label htmlFor={`sec-${s.key}`} className="mb-1 block text-sm font-medium">
                {s.title} {!s.required && <span className="font-normal text-slate">optional</span>}
              </label>
              <p className="mb-1.5 text-xs text-slate">{s.hint}</p>
              <textarea
                id={`sec-${s.key}`}
                rows={s.rows}
                className={field}
                value={sections[s.key] || ""}
                onChange={(e) => setSection(s.key, e.target.value)}
              />
            </div>
          ))}
          {!showOptional && (
            <button type="button" onClick={() => setShowOptional(true)} className="text-sm font-medium text-jacaranda-dark hover:underline">
              + Add &ldquo;Nice to have&rdquo; and &ldquo;How we hire&rdquo;
            </button>
          )}
        </div>
      </section>

      <section className="border-t border-line pt-6">
        <h2 className="font-display text-lg font-semibold">Contract and pay</h2>
        <p className="mb-2 mt-3 text-sm font-medium">
          Employment type <span className="font-normal text-slate">pick all that apply</span>
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Employment type">
          {EMPLOYMENT_TYPES.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={employmentTypes.includes(t.key)}
              onClick={() => setEmploymentTypes(toggle(employmentTypes, t.key))}
              className={chip(employmentTypes.includes(t.key))}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-medium">
            Pay <span className="font-normal text-slate">optional</span>
          </p>
          <div className="flex rounded-full bg-white/[0.06] p-0.5 text-xs" role="group" aria-label="Pay as">
            {(["exact", "range"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={props.payMode === m}
                onClick={() => props.setPayMode(m)}
                className={`rounded-full px-3 py-1 ${props.payMode === m ? "bg-white/15 text-ink" : "text-slate"}`}
              >
                {m === "exact" ? "One amount" : "A range"}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <div className="glass-field flex w-40 items-center gap-1 px-4 py-3 text-[15px]">
            <span className="text-slate-light">R</span>
            <input
              aria-label={props.payMode === "range" ? "Lowest pay" : "Pay"}
              inputMode="numeric"
              className="w-full bg-transparent outline-none"
              value={props.payMin}
              onChange={(e) => props.setPayMin(money(e.target.value))}
              placeholder={props.payMode === "range" ? "18000" : "350000"}
            />
          </div>
          {props.payMode === "range" && (
            <>
              <span className="text-slate">to</span>
              <div className="glass-field flex w-40 items-center gap-1 px-4 py-3 text-[15px]">
                <span className="text-slate-light">R</span>
                <input
                  aria-label="Highest pay"
                  inputMode="numeric"
                  className="w-full bg-transparent outline-none"
                  value={props.payMax}
                  onChange={(e) => props.setPayMax(money(e.target.value))}
                  placeholder="22000"
                />
              </div>
            </>
          )}
          <select aria-label="Pay period" className={`${field} w-auto`} value={props.payPeriod} onChange={(e) => props.setPayPeriod(e.target.value)}>
            {PAY_PERIODS.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>
        </div>
        <p className="mt-1.5 text-xs text-slate">
          <span className="font-medium text-ink">Worth adding.</span> Jobs that show pay get more applicants, and the right ones.
        </p>
      </section>

      <section className="border-t border-line pt-6">
        <h2 className="font-display text-lg font-semibold">
          Benefits <span className="text-sm font-normal text-slate">optional</span>
        </h2>
        <p className="text-sm text-slate">Tap what you offer, or add your own.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[...BENEFIT_IDEAS, ...benefits.filter((b) => !BENEFIT_IDEAS.includes(b))].map((b) => (
            <button key={b} type="button" aria-pressed={benefits.includes(b)} onClick={() => setBenefits(toggle(benefits, b))} className={chip(benefits.includes(b))}>
              {benefits.includes(b) ? "✓ " : ""}{b}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            className={`${field} py-2`}
            value={newBenefit}
            onChange={(e) => setNewBenefit(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addBenefit())}
            placeholder="e.g. 33 days paid leave"
            maxLength={60}
          />
          <button type="button" className="btn-glass glass" onClick={addBenefit}>Add</button>
        </div>
      </section>
    </div>
  );
}
