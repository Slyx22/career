"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Organisation } from "@/lib/jobs";
import { formatLocation, parseLocation, placeLabel } from "@/lib/locations";
import { LocationPicker } from "./new/LocationPicker";

/** The employer's organisation: shown on My jobs, editable, and filled in
 * on every new job. */
export function OrganisationCard({ hasJobs = true }: { hasJobs?: boolean }) {
  const [org, setOrg] = useState<Organisation | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [province, setProvince] = useState("");
  const [town, setTown] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/me/organisation", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((o: Organisation) => {
        setOrg(o);
        if (!o.saved) setEditing(true);
      })
      .catch(() => setFailed(true));
  }, []);

  function startEdit() {
    if (!org) return;
    const place = parseLocation(org.location);
    setCompany(org.company);
    setWebsite(org.website.replace(/^https?:\/\//, ""));
    setProvince(place.province);
    setTown(place.town);
    setError("");
    setEditing(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!company.trim()) return setError("Add your organisation's name.");
    setBusy(true);
    try {
      const r = await fetch("/api/me/organisation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, website, location: formatLocation(town, province) }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "Couldn't save. Try again.");
      setOrg(data);
      setEditing(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (failed) {
    return (
      <div className="mb-6 flex justify-end">
        <Link href="/employers/jobs/new" className="btn-primary">Post a job</Link>
      </div>
    );
  }
  if (!org) return <div className="glass-sheet mb-6 h-28 animate-pulse" aria-hidden="true" />;

  if (editing) {
    return (
      <form id="organisation" onSubmit={save} className="glass-sheet mb-6 scroll-mt-24 space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-lg font-semibold">{org.saved ? "Edit your organisation" : "Set up your organisation"}</h2>
          <p className="text-sm text-slate">Saved once, filled in on every job you post.</p>
        </div>
        <div>
          <label htmlFor="org-company" className="mb-1.5 block text-sm font-medium">Organisation name</label>
          <input id="org-company" className="glass-field px-4 py-3 text-[15px]" value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>
        <div>
          <label htmlFor="org-website" className="mb-1.5 block text-sm font-medium">
            Website <span className="font-normal text-slate">optional, recommended</span>
          </label>
          <div className="glass-field flex items-center gap-1 px-4 py-3 text-[15px]">
            <span className="text-slate-light">https://</span>
            <input
              id="org-website"
              className="w-full bg-transparent outline-none placeholder:text-slate-light"
              value={website}
              onChange={(e) => setWebsite(e.target.value.replace(/^https?:\/\//i, ""))}
              placeholder="kopano.co.za"
              inputMode="url"
            />
          </div>
        </div>
        <LocationPicker
          province={province}
          town={town}
          onChange={(v) => {
            setProvince(v.province);
            setTown(v.town);
          }}
        />
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <div className="flex justify-end gap-2">
          {org.saved && (
            <button type="button" className="glass btn-glass" onClick={() => setEditing(false)}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    );
  }

  const site = org.website.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <section id="organisation" aria-label="Your organisation" className="glass-sheet mb-6 scroll-mt-24 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-jacaranda/25 font-display text-lg font-semibold text-jacaranda-dark" aria-hidden="true">
            {org.company.trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-light">Your organisation</p>
            <p className="font-display text-lg font-semibold leading-tight">{org.company}</p>
            <p className="mt-0.5 text-sm text-slate">
              {placeLabel(org.location)}
              {site ? (
                <>
                  {" · "}
                  <a href={org.website} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-ink hover:underline">
                    {site}
                  </a>
                </>
              ) : (
                <>
                  {" · "}
                  <button type="button" onClick={startEdit} className="text-jacaranda-dark hover:underline">
                    add your website
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={startEdit} className="glass btn-glass">
            Edit
          </button>
          <Link href="/employers/jobs/new" className="btn-primary">
            {hasJobs ? "Post another job" : "Post a job"}
          </Link>
        </div>
      </div>
    </section>
  );
}
