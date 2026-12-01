import { NextRequest, NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// Shortlist / Not a fit / Hired. The engine checks the job is this employer's.
export async function POST(req: NextRequest, { params }: { params: { applicationId: string } }) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = await req.json().catch(() => null);
  return relay(
    `/api/jobs/applications/${encodeURIComponent(params.applicationId)}/status`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employer_user_id: userId, status: body?.status }),
    },
    "Could not update the applicant."
  );
}
