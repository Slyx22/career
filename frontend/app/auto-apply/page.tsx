import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StepGate } from "@/components/StepGate";
import { AutoApplySettings } from "./AutoApplySettings";

export const metadata = { title: "Auto-apply · Sirius" };
export const dynamic = "force-dynamic";

export default function AutoApplyPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-3xl px-4 sm:px-6">
        <StepGate next="/auto-apply" needCv title="Sign in to set up auto-apply" text="It's free. Check your CV once, then Sirius can apply for you where you clear the employer's bar.">
          <h1 className="font-display text-2xl font-semibold">Auto-apply</h1>
          <AutoApplySettings />
        </StepGate>
      </main>
      <Footer />
    </div>
  );
}
