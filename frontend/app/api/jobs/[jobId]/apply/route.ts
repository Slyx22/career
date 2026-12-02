import { NextRequest, NextResponse } from "next/server";
import { engineFetch } from "@/lib/config";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// Apply on Sirius. The CV is scored against the job's career and sent to
// the employer with the score. Manual only from the browser: auto-apply
// runs on the server.
export async function POST(req: NextRequest, { params }: { params: { jobId: string } }) {
  // Applying with a CV already checked and saved to the account.
  if ((req.headers.get("content-type") || "").includes("application/json")) {
    const body = await req.json().catch(() => null);
    if (body?.consent !== "yes") {
      return NextResponse.json(
        { error: "Please agree to share your CV, score and contact details with this employer." },
        { status: 400 }
      );
    }
    const userId = await verifiedUserId();
    if (!userId) return NextResponse.json({ error: "Sign in to apply with a saved CV." }, { status: 401 });
    return relay(
      `/api/jobs/${encodeURIComponent(params.jobId)}/apply-saved`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          cv_id: String(body.cv_id || ""),
          email: String(body.email || ""),
          phone: body.phone ? String(body.phone) : null,
        }),
      },
      "Could not send your application."
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Could not read the form." }, { status: 400 });
  }
  if (form.get("consent") !== "yes") {
    return NextResponse.json(
      { error: "Please agree to share your CV, score and contact details with this employer." },
      { status: 400 }
    );
  }
  const out = new FormData();
  for (const key of ["first_name", "surname", "email", "phone", "file", "save_cv"]) {
    const v = form.get(key);
    if (v !== null) out.set(key, v);
  }
  out.set("source", "manual");
  const userId = await verifiedUserId();
  if (userId) out.set("applicant_user_id", userId);
  else out.delete("save_cv");

  try {
    const res = await engineFetch(`/api/jobs/${encodeURIComponent(params.jobId)}/apply`, { method: "POST", body: out });
    const data = await res.json().catch(() => null);
    if (!res.ok) return NextResponse.json({ error: data?.detail || "Could not send your application." }, { status: res.status });
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "The Sirius engine is unavailable right now." }, { status: 503 });
  }
}
