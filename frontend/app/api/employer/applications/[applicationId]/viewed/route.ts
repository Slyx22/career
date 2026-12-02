import { NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// Called when an employer opens an application; the applicant is told it
// was reviewed (once).
export async function POST(_req: Request, { params }: { params: { applicationId: string } }) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return relay(`/api/jobs/applications/${encodeURIComponent(params.applicationId)}/viewed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ employer_user_id: userId }),
  });
}
