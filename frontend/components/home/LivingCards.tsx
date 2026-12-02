"use client";

import { useEffect, useState } from "react";

/**
 * Hero option A, calm: three real Sirius cards that drift slowly and
 * update quietly. A readiness score fills, an employer's update changes,
 * a certificate sits shared on LinkedIn. With reduced motion they rest.
 * Example data, labelled as such.
 */

const UPDATES = [
  { company: "Kopano Logistics", text: "shortlisted you for Junior data analyst", dot: "bg-brass-light" },
  { company: "Ubuntu Telecoms", text: "reviewed your application", dot: "bg-sky-400" },
  { company: "Bright Hill Studio", text: "sent you a message", dot: "bg-jacaranda" },
];

function useCalmCycle(ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
  return i;
}

function ScoreCard() {
  const [score, setScore] = useState(72);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let start = 0;
    // Fill gently from 40% to 72%, rest, and begin again: one quiet loop.
    const loop = (now: number) => {
      if (!start) start = now;
      const t = ((now - start) % 9000) / 9000;
      const k = t < 0.4 ? 1 - Math.pow(1 - t / 0.4, 3) : 1;
      setScore(Math.round(40 + 32 * k));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="glass-sheet w-full max-w-[17rem] p-4">
      <p className="text-[11px] text-slate-light">Example readiness score</p>
      <div className="mt-1 flex items-baseline justify-between gap-3">
        <p className="font-display font-semibold">Pearl M.</p>
        <p className="font-display text-xl font-semibold tabular-nums">{score}%</p>
      </div>
      <p className="text-sm text-slate">Junior data analyst</p>
      <div className="mt-3 h-1.5 rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-jacaranda to-brass-light" style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function UpdateCard() {
  const i = useCalmCycle(6000);
  const u = UPDATES[i % UPDATES.length];
  return (
    <div className="glass-sheet w-full max-w-[19rem] p-4" aria-live="off">
      <p className="text-[11px] text-slate-light">Notification</p>
      <div key={i} className="mt-1.5 flex gap-3 [animation:sirius-enter_0.8s_ease_both]">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${u.dot}`} aria-hidden="true" />
        <p className="text-sm leading-snug">
          <span className="font-medium">{u.company}</span> <span className="text-slate">{u.text}</span>
          <span className="mt-0.5 block text-xs text-slate-light">just now</span>
        </p>
      </div>
    </div>
  );
}

function CertificateCard() {
  return (
    <div className="glass-sheet w-full max-w-[17rem] p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/30 text-xs font-semibold">PM</span>
        <p className="text-sm leading-tight">
          Pearl M. shared a certificate
          <span className="block text-xs text-slate-light">on LinkedIn</span>
        </p>
      </div>
      <div className="paper-light mt-3 rounded-xl bg-[#FBF8F1] px-3 py-2.5">
        <p className="text-[9px] uppercase tracking-[0.16em] text-slate">Sirius readiness certificate</p>
        <p className="font-display text-sm font-semibold text-ink">72% ready · Junior data analyst</p>
      </div>
    </div>
  );
}

export function LivingCards() {
  return (
    <>
      {/* Desktop: three cards drifting beside the headline. */}
      <div className="relative hidden h-[440px] lg:block" aria-label="Example of what Sirius shows">
        <div className="float-a absolute right-6 top-2">
          <ScoreCard />
        </div>
        <div className="float-b absolute left-0 top-[165px]">
          <UpdateCard />
        </div>
        <div className="float-c absolute bottom-2 right-0">
          <CertificateCard />
        </div>
      </div>
      {/* Phones: two cards under the text. */}
      <div className="mt-10 grid gap-3 lg:hidden" aria-label="Example of what Sirius shows">
        <div className="float-a">
          <ScoreCard />
        </div>
        <div className="float-b">
          <UpdateCard />
        </div>
      </div>
    </>
  );
}
