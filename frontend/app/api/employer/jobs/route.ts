import { NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

export async function GET() {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to see your jobs." }, { status: 401 });
  return relay(`/api/jobs/employer/${encodeURIComponent(userId)}`, {}, "Could not load your jobs.");
}
