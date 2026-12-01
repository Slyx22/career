import { NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// Ranked applicants for one of the signed-in employer's jobs.
export async function GET(_req: Request, { params }: { params: { jobId: string } }) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to see applicants." }, { status: 401 });
  return relay(
    `/api/jobs/employer/${encodeURIComponent(userId)}/${encodeURIComponent(params.jobId)}`,
    {},
    "Could not load applicants."
  );
}
