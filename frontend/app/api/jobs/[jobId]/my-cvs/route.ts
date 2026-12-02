import { NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";
export const maxDuration = 30;

// The signed-in user's saved CVs, each scored against this job, best first.
export async function GET(_req: Request, { params }: { params: { jobId: string } }) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return relay(`/api/jobs/${encodeURIComponent(params.jobId)}/cvs/${encodeURIComponent(userId)}`, {}, "Couldn't load your CVs.");
}
