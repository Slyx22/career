import { NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// The signed-in job seeker's notification box.
export async function GET() {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return relay(`/api/jobs/seeker/${encodeURIComponent(userId)}/notifications`, {}, "Could not load notifications.");
}

// Mark everything as read (when the box is opened).
export async function POST() {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return relay(`/api/jobs/seeker/${encodeURIComponent(userId)}/notifications/read`, { method: "POST" });
}
