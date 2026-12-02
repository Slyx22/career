import { NextResponse } from "next/server";
import { relay, verifiedUserId } from "@/lib/jobsServer";

export const runtime = "nodejs";

// Delete a CV saved to the account.
export async function DELETE(_req: Request, { params }: { params: { cvId: string } }) {
  const userId = await verifiedUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return relay(`/api/jobs/cvs/${encodeURIComponent(userId)}/${encodeURIComponent(params.cvId)}`, { method: "DELETE" }, "Couldn't delete that CV.");
}
