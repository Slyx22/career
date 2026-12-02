// Shared by the apply panel (browser) and the evaluation page (server).

/** Set by the apply panel just before it opens an evaluation. */
export const RETURN_KEY = "sirius:return-to-application";

/** Only our own jobs pages, so ?from= can't send people elsewhere. */
export function safeReturnPath(from?: string | null): string | null {
  return from && from.startsWith("/jobs") && !from.startsWith("//") ? from : null;
}
