import { NextRequest, NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// Auto-apply settings: on/off, up to 3 industries, provinces, remote,
// contact details and which saved CV to send. Also lists saved CVs.
export async function GET(req: NextRequest) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const slug = req.nextUrl.searchParams.get("career_slug");
  const q = slug ? `?career_slug=${encodeURIComponent(slug.slice(0, 120))}` : "";
  return relay(`/api/jobs/auto-apply/${encodeURIComponent(userId)}${q}`);
}

const FIELDS = ["enabled", "families", "provinces", "remote", "cv_id", "email", "phone"] as const;

export async function POST(req: NextRequest) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Could not read that." }, { status: 400 });
  const out: Record<string, unknown> = {};
  for (const k of FIELDS) if (k in body) out[k] = body[k];
  return relay(
    `/api/jobs/auto-apply/${encodeURIComponent(userId)}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(out) },
    "Couldn't save your auto-apply settings."
  );
}
