import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ScoreRing } from "@/components/ScoreRing";
import { StepGate } from "@/components/StepGate";

export const metadata = {
  title: "Sirius for employers",
  description: "Post a job free and get applicants ranked by readiness, with a skill-by-skill reason for every rank.",
};

// The demo candidate. Example data, labelled as such on the page.
const DEMO = {
  name: "Pearl .M",
  job: "Junior data analyst",
  score: 72,
  skills: [
    { name: "SQL", found: true },
    { name: "Excel", found: true },
    { name: "Communication", found: true },
    { name: "Python", found: false },
    { name: "Data visualisation", found: false },
  ],
};

export const dynamic = "force-dynamic";

export default function EmployersPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-5xl px-4 sm:px-6">
        <StepGate next="/employers" title="Sign in to hire on Sirius" text="Posting jobs is free. Your jobs and applicants are saved to your account.">
        <section className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-jacaranda-dark">For employers</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            See exactly why a candidate fits
          </h1>
          <p className="mt-3 text-slate">
            Every applicant on Sirius arrives scored against your job, skill by skill. Ranked best match first, with
            the reason for every rank.
          </p>
        </section>

        <section className="glass-sheet mx-auto mt-8 max-w-2xl p-5 sm:p-7" aria-labelledby="demo-title">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-light">Example applicant</p>
          <div className="mt-3 flex items-center gap-5">
            <ScoreRing score={DEMO.score} size={92} id="demo" />
            <div>
              <h2 id="demo-title" className="font-display text-xl font-semibold">
                {DEMO.name}
              </h2>
              <p className="text-sm text-slate">
                {DEMO.score}% ready for {DEMO.job}
              </p>
            </div>
          </div>
          <ul className="mt-5 space-y-3">
            {DEMO.skills.map((s) => (
              <li key={s.name}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{s.name}</span>
                  <span className="text-slate">{s.found ? "on CV" : "not on CV"}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ink/[0.07]">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: s.found ? "100%" : "0%" }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-2xl bg-ink/[0.04] p-4 text-sm text-slate">
            <span className="font-medium text-ink">Why 72%:</span> strong on core data tools, with gaps in Python
            and dashboards. Trainable in weeks.
          </p>
        </section>

        <section className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
          {[
            ["Post free", "Describe the job. Sirius suggests the skills and files it under the right category."],
            ["Ranked for you", "Applicants arrive best match first, each with a full skill breakdown and CV."],
            ["You set the bar", "Auto-apply only sends candidates above the score you choose."],
          ].map(([t, d]) => (
            <div key={t} className="glass-sheet p-5">
              <h3 className="font-display font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-slate">{d}</p>
            </div>
          ))}
        </section>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/employers/jobs/new" className="btn-primary">
            Post a job
          </Link>
          <Link href="/employers/jobs" className="btn-glass glass">
            My jobs
          </Link>
        </div>
        </StepGate>
      </main>
      <Footer />
    </div>
  );
}
