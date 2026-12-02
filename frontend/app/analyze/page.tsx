import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StepGate } from "@/components/StepGate";
import { AnalyzeForm } from "./AnalyzeForm";

export const metadata = { title: "Check my CV · Sirius" };
export const dynamic = "force-dynamic";

export default function AnalyzePage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-2xl px-4 sm:px-6">
        <StepGate next="/analyze" title="Sign in to check your CV" text="It's free. Your results are saved to your account, so you can share your certificate and apply for jobs.">
          <AnalyzeForm />
        </StepGate>
      </main>
      <Footer />
    </div>
  );
}
