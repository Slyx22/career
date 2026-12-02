import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StepGate } from "@/components/StepGate";

/** Page frame for employer pages: sign in and answer "who are you?" first. */
export async function EmployerShell({ children, redirect }: { children: React.ReactNode; redirect: string }) {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-5xl px-4 sm:px-6">
        <StepGate next={redirect} title="Sign in to hire on Sirius" text="Posting jobs is free. Your jobs and applicants are saved to your account.">
          {children}
        </StepGate>
      </main>
      <Footer />
    </div>
  );
}
