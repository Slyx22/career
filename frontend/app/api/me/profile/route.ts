import { NextRequest, NextResponse } from "next/server";
import { HINT_COOKIE, relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

export async function GET() {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return relay(`/api/jobs/profile/${encodeURIComponent(userId)}`);
}

// Save the answer to "employer, job seeker or just a CV check?".
export async function POST(req: NextRequest) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const res = await relay(`/api/jobs/profile/${encodeURIComponent(userId)}/role`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: body?.role }),
  });
  // Remember the answer in this browser too (routing hint only).
  if (res.ok && ["employer", "seeker", "cv_only"].includes(body?.role)) {
    res.cookies.set(`sr_role_${userId}`, body.role, HINT_COOKIE);
  }
  return res;
}
