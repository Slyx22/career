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

const ROLES = ["employer", "seeker", "cv_only"] as const;

/** The answer to "who are you?" as remembered by this browser. The
 * welcome page sets it the moment someone picks, before the engine has
 * saved it, so a slow or sleeping engine never sends them back to the
 * question. Routing only: never used to grant access. */
export async function rememberedRole(userId: string): Promise<Profile["role"]> {
  const { cookies } = await import("next/headers");
  const v = cookies().get(`sr_role_${userId}`)?.value;
  return (ROLES as readonly string[]).includes(v || "") ? (v as Profile["role"]) : null;
}

/** Whether this browser remembers that the user has checked their CV
 * (set when a check finishes). Routing only, like rememberedRole. */
export async function rememberedCvCheck(userId: string): Promise<boolean> {
  const { cookies } = await import("next/headers");
  return cookies().get(`sr_cv_${userId}`)?.value === "1";
}

/** Cookie options for the routing hints above: a year, this site only. */
export const HINT_COOKIE = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" as const, secure: true, httpOnly: false };

/** The user's role: the engine's saved answer, or this browser's copy if
 * the engine hasn't caught up (in which case it's saved again quietly). */
export async function resolveRole(userId: string, profile: Profile | null): Promise<Profile["role"]> {
  if (profile?.role) return profile.role;
  const role = await rememberedRole(userId);
  if (role && profile) {
    engineFetch(`/api/jobs/profile/${encodeURIComponent(userId)}/role`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    }).catch(() => {});
  }
  return role;
}

/** Where each answer to "who are you?" leads. */
export function homeFor(role: Profile["role"]): string {
  if (role === "employer") return "/employers";
  return "/analyze";
}
