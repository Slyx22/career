import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AnnotatedCv } from "@/components/AnnotatedCv";
import { StarField } from "@/components/home/StarField";
import { StoryScroll } from "@/components/home/StoryScroll";
import { BothSides } from "@/components/home/BothSides";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        {/* Hero: the star map behind, the promise in front. Enters once. */}
        <section className="relative flex min-h-[100svh] items-center overflow-hidden pb-16 pt-32 sm:pt-28">
          <StarField className="absolute inset-0 h-full w-full" />
          <div className="relative mx-auto w-full max-w-5xl px-4 sm:px-6">
            <div className="max-w-2xl" data-enter>
              <h1 className="font-display text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl md:text-7xl">
                Find work you&apos;re ready for.
                <span className="block text-slate">Hire people who are.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate">
                Sirius scores every CV against the job, skill by skill, across 919 careers. Job seekers see what to
                improve. Employers see why someone fits.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/welcome" className="btn-primary">
                  I&apos;m looking for work
                </Link>
                <Link href="/welcome" className="glass btn-glass">
                  I&apos;m hiring
                </Link>
              </div>
              <p className="mt-6 text-sm text-slate-light">Free to start. Your CV file is never stored.</p>
            </div>

            {/* The product, beside the star it points to. */}
            <div
              className="glass-sheet absolute right-6 top-[58%] hidden w-64 p-4 lg:block"
              data-enter
              style={{ animationDelay: "500ms" }}
              aria-label="Example result"
            >
              <p className="text-xs text-slate-light">Example</p>
              <p className="mt-1 font-display font-semibold">Pearl M.</p>
              <p className="text-sm text-slate">72% ready · Junior data analyst</p>
              <div className="mt-3 h-1.5 rounded-full bg-white/10">
                <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-jacaranda to-brass-light" />
              </div>
            </div>
          </div>
        </section>

        <StoryScroll />

        <BothSides />

        <section aria-labelledby="lines" className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <div className="max-w-xl">
            <h2 id="lines" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Read line by line, the way an employer would
            </h2>
            <p className="mt-3 leading-relaxed text-slate">
              Your result looks at what each line of your CV shows: the skills your job needs, what South African
              employers ask for, and details you may not want to share.
            </p>
          </div>
          <div className="glass-sheet mt-8 p-3 sm:p-5">
            <AnnotatedCv />
          </div>
          <p className="mt-4 text-sm text-slate-light">
            A made-up example. Scores use skills data from O*NET, linked to South Africa&apos;s official list of job
            titles (OFO).
          </p>
        </section>

        <section aria-labelledby="close" className="mx-auto max-w-5xl px-4 pb-28 pt-10 sm:px-6">
          <div className="glass-sheet flex flex-col items-start gap-6 p-8 sm:p-12">
            <h2 id="close" className="max-w-2xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
              Your next job starts with your CV.
            </h2>
            <p className="max-w-lg text-slate">
              Sign in, check your CV in about a minute, and share your certificate wherever employers look.
            </p>
            <Link href="/welcome" className="btn-primary">
              Get started
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
