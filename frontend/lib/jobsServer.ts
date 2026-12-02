// Server-only helpers for Sirius jobs. Never import from a client component.
import { NextResponse } from "next/server";
import { engineFetch } from "@/lib/config";
import { isClerkConfigured } from "@/lib/clerk";
import type { AutoApplyStatus } from "@/lib/jobs";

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

export type Profile = {
  role: "employer" | "seeker" | "cv_only" | null;
  cv_checked: boolean;
  last_analysis_id: string | null;
  last_score: number | null;
  last_career: string | null;
};

/** The signed-in user's saved answers. Null if the engine can't be
 * reached, so callers can let people through rather than block them. */
export async function getProfile(userId: string): Promise<Profile | null> {
  try {
    // The engine sleeps when idle (Render free plan) and can take ~50s to
    // wake. This runs on the page people land on right after signing in, so
    // give up after a few seconds and let them through rather than leave
    // them on a spinner that ends in a timeout error.
    const res = await engineFetch(`/api/jobs/profile/${encodeURIComponent(userId)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** The user's auto-apply settings and saved CVs; null if the engine can't be reached. */
export async function getAutoApply(userId: string, careerSlug = ""): Promise<AutoApplyStatus | null> {
  try {
    const q = careerSlug ? `?career_slug=${encodeURIComponent(careerSlug)}` : "";
    const res = await engineFetch(`/api/jobs/auto-apply/${encodeURIComponent(userId)}${q}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Where each answer to "who are you?" leads. */
export function homeFor(role: Profile["role"]): string {
  if (role === "employer") return "/employers";
  return "/analyze";
}
