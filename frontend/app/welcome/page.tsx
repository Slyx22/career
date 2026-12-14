import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SignInPrompt } from "@/components/SignInPrompt";
import { isClerkConfigured } from "@/lib/clerk";
import { destinationFor, getProfile, resolveRole, verifiedUserId } from "@/lib/jobsServer";
import { RolePicker } from "./RolePicker";

export const metadata = { title: "Welcome · Sirius" };
export const dynamic = "force-dynamic";

// Only same-site paths, so ?next= can't send people elsewhere.
function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

export default async function WelcomePage({ searchParams }: { searchParams: { next?: string; change?: string } }) {
  const next = safeNext(searchParams.next);
  const userId = await verifiedUserId();

  if (userId) {
    const role = await resolveRole(userId, await getProfile(userId));
    if (role && !searchParams.change) redirect(destinationFor(role, next));
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-4xl px-4 sm:px-6">
        {userId ? (
          <RolePicker next={next} changing={Boolean(searchParams.change)} userId={userId} />
        ) : isClerkConfigured ? (
          <div className="mx-auto max-w-xl">
            <SignInPrompt
              title="Sign in to get started"
              text="It's free. We'll ask one question, save your answer, and take you to the right place."
              redirect={`/welcome${next ? `?next=${encodeURIComponent(next)}` : ""}`}
            />
          </div>
        ) : (
          <p className="glass-sheet p-6 text-center text-sm text-slate">Sign-in isn&apos;t available right now.</p>
        )}
      </main>
      <Footer />
    </div>
  );
}
