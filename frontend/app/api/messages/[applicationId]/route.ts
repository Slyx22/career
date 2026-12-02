import { NextRequest, NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// One conversation. The engine checks this user is its employer or applicant.
export async function GET(_req: NextRequest, { params }: { params: { applicationId: string } }) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return relay(
    `/api/jobs/messages/${encodeURIComponent(params.applicationId)}?user_id=${encodeURIComponent(userId)}`,
    {},
    "Could not load this conversation."
  );
}

export async function POST(req: NextRequest, { params }: { params: { applicationId: string } }) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => null);
  return relay(
    `/api/jobs/messages/${encodeURIComponent(params.applicationId)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, body: typeof body?.body === "string" ? body.body.slice(0, 2100) : "" }),
    },
    "Could not send your message."
  );
}
