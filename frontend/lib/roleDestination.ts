export type Role = "employer" | "seeker" | "cv_only" | null;

/** Where someone with this role lands by default. */
export function homeFor(role: Role): string {
  return role === "employer" ? "/employers" : "/analyze";
}

/**
 * Where to send someone after sign-in / the role question.
 * `next` is the page they were heading to. It wins, except that only
 * employers are sent into the employer section: a job seeker who tapped
 * "I'm hiring" by mistake still lands on their own home.
 */
export function destinationFor(role: Role, next: string | null | undefined): string {
  if (!next) return homeFor(role);
  if (next.startsWith("/employers") && role !== "employer") return homeFor(role);
  return next;
}
