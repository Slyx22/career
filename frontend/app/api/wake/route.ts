import { NextResponse } from "next/server";
import { engineFetch } from "@/lib/config";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Wakes the engine (it sleeps when idle on Render's free plan). The sign-in
 * card calls this as soon as it shows, so by the time someone has signed in
 * and lands on their next page, the engine is awake and answers quickly.
 */
export async function GET() {
  try {
    const res = await engineFetch("/health", { cache: "no-store", signal: AbortSignal.timeout(55000) });
    return NextResponse.json({ awake: res.ok });
  } catch {
    return NextResponse.json({ awake: false });
  }
}
