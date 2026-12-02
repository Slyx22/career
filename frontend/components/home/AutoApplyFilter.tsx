"use client";

import { useEffect, useRef, useState } from "react";

/**
 * "Auto-apply that employers trust": CVs drift toward an employer's
 * inbox, a glowing bar lets only matches through, and the rest turn back
 * with steps to improve. Example data. Pauses off screen; with reduced
 * motion it shows one still moment.
 */

const BAR = 60;
const LANES = 5;
// A fixed, varied sequence so the story always reads the same way.
const PEOPLE: [string, number][] = [
  ["Pearl M.", 72], ["Sipho N.", 41], ["Lerato K.", 66], ["Thabo D.", 52], ["Naledi S.", 81],
  ["Kagiso M.", 38], ["Ayanda Z.", 63], ["Lindiwe P.", 47], ["Musa B.", 77], ["Zanele R.", 55],
  ["Tumi L.", 69], ["Bongani H.", 44],
];

type Chip = { id: number; name: string; score: number; lane: number; pass: boolean };

export function AutoApplyFilter() {
  const [chips, setChips] = useState<Chip[]>([]);
  const [inbox, setInbox] = useState<{ id: number; name: string; score: number }[]>([]);
  const [still, setStill] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      setInbox(
        PEOPLE.filter(([, s]) => s >= BAR)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([name, score], id) => ({ id, name, score }))
      );
      return;
    }
    let n = 0;
    let visible = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (stage.current) io.observe(stage.current);

    const spawn = () => {
      if (!visible || document.hidden) return;
      const [name, score] = PEOPLE[n % PEOPLE.length];
      const chip: Chip = { id: n, name, score, lane: n % LANES, pass: score >= BAR };
      n++;
      setChips((c) => [...c, chip]);
      // When a match reaches the inbox, rank it in.
      if (chip.pass) {
        timers.push(
          setTimeout(() => {
            setInbox((list) =>
              [...list.filter((x) => x.name !== chip.name), { id: chip.id, name: chip.name, score: chip.score }]
                .sort((a, b) => b.score - a.score)
                .slice(0, 5)
            );
          }, 2600)
        );
      }
      timers.push(setTimeout(() => setChips((c) => c.filter((x) => x.id !== chip.id)), 3400));
    };
    spawn();
    const t = setInterval(spawn, 700);
    return () => {
      clearInterval(t);
      timers.forEach(clearTimeout);
      io.disconnect();
    };
  }, []);

  return (
    <section aria-labelledby="autoapply" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-24 sm:px-6">
      <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <h2 id="autoapply" className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
            Auto-apply that employers trust
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-slate">
            Bulk auto-apply floods employers with CVs nobody reads. Sirius only sends yours where you clear the
            employer&apos;s bar, so the CVs that arrive are worth opening.
          </p>
          <ul className="mt-7 space-y-3 text-sm">
            {[
              ["Checked first", "No one can auto-apply without a full CV evaluation."],
              ["Only above the bar", "Each employer sets the score auto-applicants must reach."],
              ["Never a flood", "At most 20 auto-applicants per job, ranked best match first."],
              ["No dead ends", "Below the bar? You get steps to improve, not silence."],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300" aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
                </span>
                <span>
                  <span className="font-medium">{t}.</span> <span className="text-slate">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div
          ref={stage}
          className="glass-sheet relative h-[400px] overflow-hidden p-0"
          role="img"
          aria-label={`Example: CVs scoring ${BAR}% or more pass the employer's bar into a ranked inbox; the rest turn back with steps to improve.`}
        >
          {/* The bar */}
          <div className="absolute inset-y-0 left-[46%] w-px bg-gradient-to-b from-transparent via-jacaranda to-transparent shadow-[0_0_18px_2px_rgba(139,123,240,0.55)]" aria-hidden="true" />
          <p className="absolute left-[46%] top-4 -translate-x-1/2 whitespace-nowrap rounded-full bg-jacaranda/25 px-3 py-1 text-xs font-medium text-jacaranda-dark" aria-hidden="true">
            Employer&apos;s bar · {BAR}%
          </p>

          {/* CVs on their way */}
          {!still &&
            chips.map((c) => (
              <div
                key={c.id}
                className={`absolute left-0 rounded-xl border px-2.5 py-1.5 text-[11px] leading-tight backdrop-blur ${
                  c.pass
                    ? "border-emerald-400/40 bg-emerald-400/10 [animation:aa-pass_3.4s_cubic-bezier(.4,0,.2,1)_both]"
                    : "border-white/15 bg-white/[0.07] [animation:aa-bounce_3.4s_cubic-bezier(.4,0,.2,1)_both]"
                }`}
                style={{ top: `${64 + c.lane * 62}px` }}
                aria-hidden="true"
              >
                <span className="block font-medium">{c.name}</span>
                <span className={c.pass ? "text-emerald-300" : "text-slate"}>CV · {c.score}%</span>
                {!c.pass && <span className="block text-[10px] text-brass-light [animation:aa-note_3.4s_both]">steps to improve</span>}
              </div>
            ))}

          {/* The employer's inbox */}
          <div className="absolute inset-y-4 right-4 w-[40%] rounded-2xl bg-white/[0.05] p-3" aria-hidden="true">
            <p className="text-[11px] font-medium">Employer inbox</p>
            <p className="text-[10px] text-slate-light">ranked best match first</p>
            <ul className="mt-3 space-y-1.5">
              {inbox.map((r, i) => (
                <li key={r.name} className="flex items-center justify-between rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[11px] [animation:sirius-enter_0.6s_ease_both]">
                  <span><span className="mr-1.5 text-slate-light">{i + 1}</span>{r.name}</span>
                  <span className="font-semibold text-emerald-300">{r.score}%</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <p className="mt-4 text-right text-xs text-slate-light">Example names and scores.</p>
    </section>
  );
}
