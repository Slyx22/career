import Link from "next/link";
import { EmployerShell } from "@/components/EmployerShell";
import { engineFetch } from "@/lib/config";
import { verifiedUserId } from "@/lib/jobsServer";
import type { EmployerJob } from "@/lib/jobs";
import { placeLabel } from "@/lib/locations";
import { OrganisationCard } from "./OrganisationCard";

export const metadata = { title: "My jobs · Sirius" };
export const dynamic = "force-dynamic";

async function loadJobs(): Promise<EmployerJob[] | null> {
  const userId = await verifiedUserId();
  if (!userId) return [];
  try {
    const res = await engineFetch(`/api/jobs/employer/${encodeURIComponent(userId)}`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()).jobs;
  } catch {
    return null;
  }
}

export default async function MyJobsPage() {
  const jobs = await loadJobs();
  return (
    <EmployerShell redirect="/employers/jobs">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-5 font-display text-2xl font-semibold">My jobs</h1>
        <OrganisationCard hasJobs={!!jobs && jobs.length > 0} />
        {jobs === null && <p className="glass-sheet p-5 text-sm text-slate">Couldn&apos;t load your jobs. Try again in a moment.</p>}
        {jobs && jobs.length === 0 && (
          <div className="glass-sheet p-6 text-center">
            <p className="font-display text-lg font-semibold">Post your first job</p>
            <p className="mt-1 text-sm text-slate">Applicants arrive ranked by readiness, each with a skill breakdown.</p>
          </div>
        )}
        <ul className="space-y-3">
          {jobs?.map((j) => (
            <li key={j.id}>
              <Link href={`/employers/jobs/${j.id}`} className="glass-sheet focus-ring block p-5 hover:bg-white/[0.08]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-display text-lg font-semibold">{j.title}</span>
                  <span className={`rounded-full px-3 py-0.5 text-xs font-medium ${j.status === "open" ? "bg-emerald-500/15 text-emerald-300" : "bg-ink/[0.06] text-slate"}`}>
                    {j.status === "open" ? "Open" : j.status === "filled" ? "Filled" : "Closed"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate">
                  {placeLabel(j.location)} · {j.job_type_label} · {j.family}
                </p>
                <p className="mt-2 text-sm">
                  <span className="font-medium">{j.applicant_count ?? 0}</span> applicants
                  {(j.auto_count ?? 0) > 0 && <span className="text-slate"> · {j.auto_count} auto-matched</span>}
                  <span className="text-slate"> · {j.apply_url ? "applications on your own site" : `auto-apply bar ${j.auto_apply_bar}%`}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </EmployerShell>
  );
}
