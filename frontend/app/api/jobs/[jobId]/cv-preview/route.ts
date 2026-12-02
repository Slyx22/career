import { NextRequest, NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";
export const maxDuration = 30;

// "Why 72%?": the full evaluation of one saved CV for this job.
export async function POST(req: NextRequest, { params }: { params: { jobId: string } }) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => null);
  return relay(
    `/api/jobs/${encodeURIComponent(params.jobId)}/cv-preview`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ user_id: userId, cv_id: String(body?.cv_id || "") }) },
    "Couldn't open that evaluation."
  );
}
