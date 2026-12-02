import { NextRequest, NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// Public job search. Only these filters are passed on to the engine.
export async function GET(req: NextRequest) {
  const params = new URLSearchParams();
  for (const key of ["q", "family", "job_type", "location", "work_setting"]) {
    const v = req.nextUrl.searchParams.get(key);
    if (v) params.set(key, v.slice(0, 120));
  }
  return relay(`/api/jobs?${params}`, {}, "Could not load jobs.");
}

// Post a job. The employer is always the signed-in user.
export async function POST(req: NextRequest) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to post a job." }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Could not read the job." }, { status: 400 });
  }
  return relay(
    "/api/jobs",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, employer_user_id: userId }),
    },
    "Could not post the job."
  );
}
