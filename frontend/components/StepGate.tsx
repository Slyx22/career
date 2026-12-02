import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInPrompt } from "@/components/SignInPrompt";
import { isClerkConfigured } from "@/lib/clerk";
import { getProfile, rememberedCvCheck, rememberedRole, resolveRole, verifiedUserId } from "@/lib/jobsServer";
import { RememberSteps } from "@/components/RememberSteps";

/**
 * The Sirius order of things:
 *   1. sign in,
 *   2. answer "employer, job seeker or just a CV check?" once (/welcome),
 *   3. job seekers check their CV before they see jobs.
 * Pages wrap their content in this; it shows the right step instead when
 * one is missing.
 */
export async function StepGate({
  children,
  next,
  needCv = false,
  title = "Sign in to continue",
  text = "It's free. Your answers and results are saved, so you're never asked twice.",
}: {
  children: React.ReactNode;
  next: string;
  needCv?: boolean;
  title?: string;
  text?: string;
}) {
  const userId = await verifiedUserId();
  const welcome = `/welcome?next=${encodeURIComponent(next)}`;

  if (!userId) {
    if (!isClerkConfigured) {
      return (
        <div className="glass-sheet mx-auto max-w-xl p-6 text-center">
          <p className="font-display text-lg font-semibold">Sign-in isn&apos;t available right now</p>
          <p className="mt-1 text-sm text-slate">Please try again a little later.</p>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-xl">
        <SignInPrompt title={title} text={text} redirect={welcome} />
      </div>
    );
  }

  // Fast path: this browser already knows they answered "who are you?"
  // (and checked their CV, where that's needed), so the page shows straight
  // away without asking the engine, which may be asleep. Routing only:
  // every action still checks the account on the server.
  const knownRole = await rememberedRole(userId);
  if (knownRole && (!needCv || (await rememberedCvCheck(userId)))) {
    return <>{children}</>;
  }

  const profile = await getProfile(userId);
  // If the engine can't be reached, let people through rather than block them.
  const role = await resolveRole(userId, profile);
  if (profile && !role) redirect(welcome);
  // Remember what the engine said, so next time is the fast path.
  const remember = <RememberSteps userId={userId} role={role} cvChecked={Boolean(profile?.cv_checked)} />;

  if (needCv && profile && !profile.cv_checked) {
    return (
      <div className="glass-sheet mx-auto max-w-xl p-6 text-center sm:p-8">
        {remember}
        <p className="font-display text-xl font-semibold">Check your CV first</p>
        <p className="mt-2 text-sm text-slate">
          It takes about a minute. You&apos;ll get your readiness score, steps to improve it and a certificate you can
          post on LinkedIn and other sites, so employers can find you even when you&apos;re not on Sirius. Then the jobs
          open up.
        </p>
        <Link href="/analyze" className="btn-primary mt-5">
          Check my CV
        </Link>
      </div>
    );
  }

  return (
    <>
      {remember}
      {children}
    </>
  );
}
