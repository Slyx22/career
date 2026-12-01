import { NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// The signed-in user's conversations (as employer and as applicant).
export async function GET() {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return relay(`/api/jobs/inbox/${encodeURIComponent(userId)}`, {}, "Could not load your messages.");
}
