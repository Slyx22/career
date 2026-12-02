"use client";

import { useMemo, useState } from "react";
import { PROVINCES, TOWNS, formatLocation, provinceOf, type Province } from "@/lib/locations";

/**
 * Where the job is: a province, a town or city, both, or neither. Tapping a
 * listed town fills in its province too.
 */
export function LocationPicker({
  province,
  town,
  onChange,
}: {
  province: string;
  town: string;
  onChange: (next: { province: string; town: string }) => void;
}) {
  const [focused, setFocused] = useState(false);

  const suggestions = useMemo(() => {
    const q = town.trim().toLowerCase();
    const pool = province
      ? TOWNS[province as Province].map((t) => ({ town: t, province: province as Province }))
      : PROVINCES.flatMap((p) => TOWNS[p].map((t) => ({ town: t, province: p })));
    const list = q ? pool.filter((x) => x.town.toLowerCase().includes(q)) : pool;
    // Hide the list once the box holds exactly a listed town.
    if (list.length === 1 && list[0].town.toLowerCase() === q) return [];
    return list.slice(0, 8);
  }, [town, province]);

  const setTown = (t: string) => {
    const p = provinceOf(t);
    onChange({ town: t, province: p ?? province });
  };

  const shown = formatLocation(town, province);

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-sm font-medium">
          Where is the job? <span className="font-normal text-slate">optional</span>
        </p>
        {shown && (
          <button
            type="button"
            className="text-xs text-slate underline-offset-2 hover:text-ink hover:underline"
            onClick={() => onChange({ province: "", town: "" })}
          >
            Clear
          </button>
        )}
      </div>
      <p className="mt-1 rounded-2xl bg-sky-400/10 px-3.5 py-2.5 text-sm leading-relaxed text-slate">
        <span className="font-medium text-ink">Worth adding.</span> Job seekers search by province, and auto-apply
        only sends CVs to jobs in places people chose, so a job without a location gets no auto-applicants.
        Applicants also know if they can get there. Add a province, a town, or both.
      </p>

      <p className="mb-2 mt-4 text-xs font-medium uppercase tracking-wide text-slate-light">Province</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Province">
        {PROVINCES.map((p) => {
          const on = province === p;
          return (
            <button
              key={p}
              type="button"
              aria-pressed={on}
              onClick={() => onChange({ town: on || !town || provinceOf(town) === p || !provinceOf(town) ? town : "", province: on ? "" : p })}
              className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                on ? "bg-jacaranda/35 text-ink ring-1 ring-jacaranda/70" : "bg-white/[0.06] text-slate hover:bg-white/[0.1] hover:text-ink"
              }`}
            >
              {p}
            </button>
          );
        })}
      </div>

      <label htmlFor="town" className="mb-2 mt-4 block text-xs font-medium uppercase tracking-wide text-slate-light">
        Town or city
      </label>
      <div className="relative">
        <input
          id="town"
          className="glass-field px-4 py-3 text-[15px]"
          value={town}
          onChange={(e) => setTown(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder={province ? `e.g. ${TOWNS[province as Province][0]}` : "e.g. Sandton or Durban"}
          autoComplete="off"
        />
        {focused && suggestions.length > 0 && (
          <ul className="glass-popover absolute z-30 mt-2 max-h-64 w-full overflow-y-auto overscroll-contain rounded-[18px] border border-white/15 p-1.5 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.75)]">
            {suggestions.map((s) => (
              <li key={`${s.province}-${s.town}`}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange({ town: s.town, province: s.province });
                    setFocused(false);
                  }}
                  className="flex w-full items-baseline justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-white/[0.09]"
                >
                  <span>{s.town}</span>
                  <span className="text-xs text-slate">{s.province}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-2 text-xs text-slate">
        {shown ? (
          <>
            Shown to job seekers as <span className="font-medium text-ink">{shown}</span>
          </>
        ) : (
          "Skipped: the job will show as “Location not given”."
        )}
      </p>
    </div>
  );
}
