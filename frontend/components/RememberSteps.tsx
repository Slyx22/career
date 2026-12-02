"use client";

import { useEffect } from "react";

/**
 * Stores in this browser what the engine said about the signed-in user
 * (their answer to "who are you?" and whether they've checked their CV),
 * so the next page can open without waiting for the engine. Routing hints
 * only; the server still checks the account for every action.
 */
export function RememberSteps({ userId, role, cvChecked }: { userId: string; role: string | null; cvChecked: boolean }) {
  useEffect(() => {
    const opts = "; path=/; max-age=31536000; samesite=lax; secure";
    try {
      if (role) document.cookie = `sr_role_${userId}=${role}${opts}`;
      if (cvChecked) document.cookie = `sr_cv_${userId}=1${opts}`;
    } catch {
      /* cookies blocked: the engine is asked each time instead */
    }
  }, [userId, role, cvChecked]);
  return null;
}
