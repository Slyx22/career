import { notFound } from "next/navigation";
import { EmployerShell } from "@/components/EmployerShell";
import { engineFetch } from "@/lib/config";
import { verifiedUserId } from "@/lib/jobsServer";
import type { Application, EmployerJob } from "@/lib/jobs";
import { Applicants } from "./Applicants";
import { placeLabel } from "@/lib/locations";

export const metadata = { title: "Applicants · Sirius" };
export const dynamic = "force-dynamic";

async function load(jobId: string): Promise<{ job: EmployerJob; applications: Application[] } | null | "missing"> {
  const userId = await verifiedUserId();
  if (!userId) return null;
  try {
    const res = await engineFetch(`/api/jobs/employer/${encodeURIComponent(userId)}/${encodeURIComponent(jobId)}`, { cache: "no-store" });
    if (res.status === 404) return "missing";
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default async function JobApplicantsPage({ params, searchParams }: { params: { jobId: string }; searchParams: { posted?: string } }) {
  const data = await load(params.jobId);
  if (data === "missing") notFound();
  return (
    <EmployerShell redirect={`/employers/jobs/${params.jobId}`}>
      {data ? (
        <div className="mx-auto max-w-3xl">
          {searchParams.posted && (
            <p className="mb-4 rounded-2xl bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
              Your job is live. Applicants will appear here, best match first.
            </p>
          )}
          <h1 className="font-display text-2xl font-semibold">{data.job.title}</h1>
          <p className="mt-1 text-sm text-slate">
            {data.job.company} · {placeLabel(data.job.location)} · {data.job.job_type_label} · {data.job.family} · {data.job.apply_url ? "applications on your own site" : `auto-apply bar ${data.job.auto_apply_bar}%`}
          </p>
          <Applicants initial={data.applications} />
        </div>
      ) : (
        <p className="glass-sheet p-5 text-sm text-slate">Couldn&apos;t load this job. Try again in a moment.</p>
      )}
    </EmployerShell>
  );
}
