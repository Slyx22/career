import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SignInPrompt } from "@/components/SignInPrompt";
import { isClerkConfigured } from "@/lib/clerk";
import { verifiedUserId } from "@/lib/jobsServer";

/** Page frame for employer pages: shows a sign-in card instead of the
 * page when nobody is signed in. */
export async function EmployerShell({ children, redirect }: { children: React.ReactNode; redirect: string }) {
  const userId = await verifiedUserId();
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-5xl px-4 sm:px-6">
        {userId ? (
          children
        ) : isClerkConfigured ? (
          <div className="mx-auto max-w-xl">
            <SignInPrompt title="Sign in to hire on Sirius" text="Posting jobs is free. Your jobs and applicants are saved to your account." redirect={redirect} />
          </div>
        ) : (
          <div className="glass-sheet mx-auto max-w-xl p-6 text-center">
            <p className="font-display text-lg font-semibold">Sign-in isn&apos;t available right now</p>
            <p className="mt-1 text-sm text-slate">Employer accounts turn on once sign-in is set up.</p>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
