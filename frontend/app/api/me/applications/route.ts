import { NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

export async function GET() {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return relay(`/api/jobs/seeker/${encodeURIComponent(userId)}/applications`, {}, "Could not load your applications.");
}
