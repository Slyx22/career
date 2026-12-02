import { NextRequest, NextResponse } from "next/server";
import { engineFetch } from "@/lib/config";
import { HINT_COOKIE, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let incomingForm: FormData;
  try {
    incomingForm = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Could not read the submitted form." },
      { status: 400 }
    );
  }

  if (incomingForm.get("consent") !== "yes") {
    return NextResponse.json(
      { error: "Please agree to the Terms and Privacy Policy before uploading your CV." },
      { status: 400 }
    );
  }
  incomingForm.delete("consent");

  // Saving the CV to the account: only for the verified signed-in user who
  // ticked the box. Never trust a user id sent by the browser.
  const wantsSave = incomingForm.get("save_cv") === "yes";
  incomingForm.delete("save_cv");
  incomingForm.delete("user_id");
  const signedInUser = await verifiedUserId();
  if (signedInUser && wantsSave) {
    incomingForm.append("user_id", signedInUser);
    incomingForm.append("save_cv", "yes");
  }

  try {
    const res = await engineFetch(`/api/analyze`, {
      method: "POST",
      body: incomingForm,
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      return NextResponse.json(
        { error: data?.detail || "Analysis failed. Please try again." },
        { status: res.status }
      );
    }

    // Remember the check on the user's profile, so the jobs section opens.
    const userId = signedInUser;
    if (userId && data?.analysis_id) {
      await engineFetch(`/api/jobs/profile/${encodeURIComponent(userId)}/cv-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysis_id: data.analysis_id }),
      }).catch(() => null);
    }

    const out = NextResponse.json(data);
    // Remember in this browser that they've checked their CV, so the jobs
    // pages open straight away next time (routing hint only).
    if (userId && data?.analysis_id) out.cookies.set(`sr_cv_${userId}`, "1", HINT_COOKIE);
    return out;
  } catch {
    return NextResponse.json(
      {
        error:
          "The analysis engine is unavailable right now. Please make sure the Python API is running and try again.",
      },
      { status: 503 }
    );
  }
}
