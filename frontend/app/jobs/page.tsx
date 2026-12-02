import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StepGate } from "@/components/StepGate";
import { Suspense } from "react";
import { JobSearch } from "./JobSearch";

export const metadata = {
  title: "Jobs · Sirius",
  description: "Search jobs and apply on Sirius. Your CV is scored against every job you apply for.",
};

export const dynamic = "force-dynamic";

export default function JobsPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-6xl px-4 sm:px-6">
        <StepGate next="/jobs" needCv title="Sign in to see jobs" text="It's free. Check your CV once, then apply for jobs with your readiness score attached.">
          <Suspense fallback={null}>
            <JobSearch />
          </Suspense>
        </StepGate>
      </main>
      <Footer />
    </div>
  );
}
