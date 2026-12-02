// Server-only helper for auto-apply. Never import from a client component.
import { engineFetch } from "@/lib/config";
import type { AutoApplyStatus } from "@/lib/jobs";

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
