import { NextRequest, NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// The employer's saved organisation: name, website and location.
export async function GET() {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return relay(`/api/jobs/profile/${encodeURIComponent(userId)}/organisation`);
}

export async function POST(req: NextRequest) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => null);
  return relay(`/api/jobs/profile/${encodeURIComponent(userId)}/organisation`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ company: body?.company ?? "", website: body?.website ?? "", location: body?.location ?? "" }),
  });
}
