import { NextRequest, NextResponse } from "next/server";
import { engineFetch } from "@/lib/config";
import { verifiedUserId } from "@/lib/jobsServer";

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
    const userId = await verifiedUserId();
    if (userId && data?.analysis_id) {
      await engineFetch(`/api/jobs/profile/${encodeURIComponent(userId)}/cv-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysis_id: data.analysis_id }),
      }).catch(() => null);
    }

    return NextResponse.json(data);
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
