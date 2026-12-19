import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ScoreRing } from "@/components/ScoreRing";
import { SkillBar } from "@/components/SkillBar";
import { GenerateCertificateButton } from "@/components/GenerateCertificateButton";
import { TrackView } from "@/components/TrackView";
import { CvBasicsCard, PrivacyNotice, SaChecklist } from "@/components/ResultsGuidance";
import { fetchAnalysis } from "@/lib/serverApi";
import { BackToApplication } from "@/components/BackToApplication";
import { safeReturnPath } from "@/lib/returnPath";
import { getProfile, verifiedUserId } from "@/lib/jobsServer";
import { getAutoApply } from "@/lib/autoApplyServer";
import { AutoApplyPick } from "./AutoApplyPick";
import { SkillBreakdownItem } from "@/lib/types";

// Job-specific groups first, broad skills after, tools last.
const CATEGORY_ORDER = ["Knowledge", "Technical skills", "Management", "Core skills", "People skills"];

function groupByCategory(items: SkillBreakdownItem[]) {
  const groups = new Map<string, SkillBreakdownItem[]>();
  for (const item of items) {
    const key = item.is_tool ? "Tools and software" : item.category;
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }
  const rank = (k: string) => {
    if (k === "Tools and software") return 99;
    const i = CATEGORY_ORDER.indexOf(k);
    return i === -1 ? 50 : i;
  };
  return Array.from(groups.entries()).sort((a, b) => rank(a[0]) - rank(b[0]));
}

// Results include the name typed in, so keep them out of search engines.
export const metadata = { robots: { index: false, follow: false } };

export default async function ResultsPage({
  params,
  searchParams,
}: {
  params: { analysisId: string };
  searchParams: { from?: string };
}) {
  const analysis = await fetchAnalysis(params.analysisId);
  // Opened from the apply panel ("Why 72%?"): offer the way back.
  const returnTo = safeReturnPath(searchParams.from);

  if (!analysis) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="page-top mx-auto max-w-xl px-4">
          <section className="glass-sheet p-8 text-center">
            <h1 className="font-display text-2xl text-ink">
              Analysis not found
            </h1>
            <p className="mt-3 text-sm text-slate">
              This analysis may have been removed or the link is incorrect. Check your CV again to get a new result.
            </p>
            <Link href="/analyze" className="btn-primary mt-6">
              Check my CV
            </Link>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  const grouped = groupByCategory(analysis.skill_breakdown);

  // Straight after their own check: show where this career stands among
  // their 3 auto-apply picks.
  let pick: { family: string; families: string[] } | null = null;
  if (!returnTo) {
    const userId = await verifiedUserId();
    const profile = userId ? await getProfile(userId) : null;
    if (userId && profile?.last_analysis_id === analysis.analysis_id) {
      const auto = await getAutoApply(userId, analysis.career_slug);
      if (auto?.career_family) pick = { family: auto.career_family, families: auto.families };
    }
  }

  const reqs = analysis.sa_requirements ?? [];

  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-3xl space-y-5 px-4 sm:px-6">
        {returnTo && <BackToApplication from={returnTo} />}
        <TrackView
          event="results_view"
          career={analysis.career_slug}
          careerLabel={analysis.career}
          detail={analysis.score >= 70 ? "score_70_plus" : "score_below_70"}
        />
        <section className="glass-sheet p-6 sm:p-8">
          <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <ScoreRing score={analysis.score} size={148} animate id="result" />
            <div className="min-w-0">
              <p className="text-sm text-slate">Career readiness for</p>
              <h1 className="mt-1 font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
                {analysis.career}
              </h1>
              {analysis.onet_career && analysis.onet_career !== analysis.career && (
                <p className="mt-2 text-xs leading-relaxed text-slate">
                  Skills compared with the international occupation &ldquo;{analysis.onet_career}&rdquo; (O*NET),
                  the closest match to this South African job title.
                </p>
              )}
              {(analysis.missing_registrations ?? []).length > 0 && (
                <p className="mt-3 rounded-2xl bg-brass/10 px-3 py-2 text-sm text-brass-dark">
                  Held at 69 until your CV shows your {analysis.missing_registrations!.join(" and ")}. The law requires
                  it for this job. If you have it, add it with your number.
                </p>
              )}
              {!analysis.method_version && (
                <p className="mt-3 rounded-2xl bg-brass/10 px-3 py-2 text-sm text-brass-dark">
                  We&apos;ve changed how scores are worked out since this check. This result uses the old method, so
                  your score today may be different, often lower: high scores now need your CV to clearly show the
                  career&apos;s main skills.{" "}
                  <Link href="/analyze" className="font-medium underline">
                    Check your CV again
                  </Link>{" "}
                  to see your up-to-date score.
                </p>
              )}
              {analysis.score >= 70 && (
                <p className="mt-3 rounded-2xl bg-ink/[0.04] px-3 py-2 text-sm text-slate">
                  70+ means your skills match this career. Some jobs also ask for years of experience, so check what
                  each job asks for before you apply.
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 border-t border-ink/[0.07] pt-6">
            <p className="mb-3 text-sm text-slate">
              Get your certificate and post it on LinkedIn and other sites. Employers who hire through Sirius search
              there too, so you can be found even when you&apos;re not on Sirius.
            </p>
            <GenerateCertificateButton
              analysisId={analysis.analysis_id}
              firstName={analysis.first_name}
              surname={analysis.surname}
              careerSlug={analysis.career_slug}
              careerLabel={analysis.career}
            />
            {!returnTo && (
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-ink/[0.07] pt-5">
                <p className="flex-1 text-sm text-slate">Shared it? Now find jobs where your score counts.</p>
                <Link href="/jobs" className="btn-glass glass">Find jobs →</Link>
              </div>
            )}
          </div>
        </section>

        {pick && <AutoApplyPick family={pick.family} initialFamilies={pick.families} career={analysis.career} />}

        <section className="glass-sheet p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold tracking-tight">Your next steps</h2>
          <p className="mt-1 text-sm text-slate">Most valuable first. Each one is something to add or change on your CV.</p>
          <ol className="mt-5 space-y-3">
            {analysis.recommendations.map((rec, i) => (
              <li key={i} className="flex gap-3 rounded-2xl bg-white/[0.08] p-3.5 text-sm leading-relaxed">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-[#12152a]">
                  {i + 1}
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ol>
        </section>

        <PrivacyNotice warnings={analysis.privacy_warnings ?? []} advice={analysis.privacy_advice} />

        <section className="glass-sheet grid grid-cols-1 gap-8 p-6 sm:p-8 md:grid-cols-2">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight">Strengths</h2>
            <ul className="mt-4 space-y-2.5">
              {analysis.strengths.length === 0 && (
                <li className="text-sm text-slate">No strong evidence found yet for this job&apos;s core skills.</li>
              )}
              {analysis.strengths.map((s) => (
                <li key={s} className="flex items-center gap-2.5 text-sm">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-jacaranda/15 text-[11px] text-jacaranda-dark">
                    &#10003;
                  </span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight">Biggest gaps</h2>
            <ul className="mt-4 space-y-2.5">
              {analysis.gaps.length === 0 && <li className="text-sm text-slate">No major gaps found.</li>}
              {analysis.gaps.map((g) => (
                <li key={g} className="flex items-center gap-2.5 text-sm">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brass/15 text-[11px] font-semibold text-brass-dark">
                    !
                  </span>
                  {g}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <SaChecklist reqs={reqs} />

        <CvBasicsCard basics={analysis.cv_basics ?? []} />

        <section className="glass-sheet p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold tracking-tight">Skill breakdown</h2>
          <p className="mt-1 text-sm text-slate">
            A full bar means the skill was found on your CV. Essential skills are the ones that set this job apart,
            and they count most. Missing skills come with a tip on how to show them.
          </p>
          <div className="mt-6 space-y-7">
            {grouped.map(([category, items]) => (
              <div key={category}>
                <h3 className="text-sm font-semibold text-slate">
                  {category}
                  {category === "Tools and software" && (
                    <span className="ml-1 font-normal">
                      ({items.filter((i) => i.present).length} of {items.length} found, any 3 give full credit)
                    </span>
                  )}
                </h3>
                <div className="mt-1 divide-y divide-ink/[0.06]">
                  {items.map((item) => (
                    <SkillBar key={item.slug} item={item} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>


        <p className="px-2 text-xs leading-relaxed text-slate">{analysis.benchmark_disclaimer}</p>
      </main>
      <Footer />
    </div>
  );
}
