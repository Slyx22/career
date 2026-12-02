import { NextRequest, NextResponse } from "next/server";
import { relay } from "@/lib/jobsServer";

export const runtime = "nodejs";

// Read-only helpers for the post-a-job form, whitelisted one by one.
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const kind = sp.get("kind");
  const enc = (k: string) => encodeURIComponent((sp.get(k) || "").slice(0, 120));
  switch (kind) {
    case "meta":
      return relay("/api/jobs/meta");
    case "suggest":
      return relay(`/api/jobs/suggest?title=${enc("title")}`);
    case "certifications":
      return relay(`/api/jobs/certifications?family=${enc("family")}`);
    case "careers":
      return relay("/api/careers");
    default:
      return NextResponse.json({ error: "Unknown lookup." }, { status: 400 });
  }
}
