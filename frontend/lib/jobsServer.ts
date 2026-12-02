// Server-only helpers for Sirius jobs. Never import from a client component.
import { NextResponse } from "next/server";
import { engineFetch } from "@/lib/config";
import { isClerkConfigured } from "@/lib/clerk";

/** The signed-in Clerk user id, verified on the server. Never trust an id
 * sent by the browser. */
export async function verifiedUserId(): Promise<string | null> {
  if (!isClerkConfigured) {
    // Local development without Clerk: DEV_USER_ID stands in for a signed-in
    // user. Never used in production builds.
    return process.env.NODE_ENV !== "production" && process.env.DEV_USER_ID ? process.env.DEV_USER_ID : null;
  }
  const { auth } = await import("@clerk/nextjs/server");
  const { userId } = await auth();
  return userId ?? null;
}

/** Calls the engine and passes its answer (or a friendly error) back. */
export async function relay(path: string, init: Omit<RequestInit, "next"> = {}, fallback = "Something went wrong. Please try again.") {
  try {
    const res = await engineFetch(path, { cache: "no-store", ...init });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return NextResponse.json({ error: data?.detail || fallback }, { status: res.status });
    }
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "The Sirius engine is unavailable right now." }, { status: 503 });
  }
}
