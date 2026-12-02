"use client";

import { useEffect, useRef, useState } from "react";

/**
 * "From CV to hired": the home page's one scroll moment. The section pins
 * while four steps play on a single app frame; scrolling moves the story,
 * nothing else on the page moves with the scroll. On phones and with
 * reduced motion the steps simply stack, each with its finished picture.
 */

const STEPS = [
  {
    title: "Upload your CV",
    text: "Pick the job you want. Sirius reads your CV the way an employer would, skill by skill.",
  },
  {
    title: "See exactly where you stand",
    text: "A readiness score out of 100, the skills you already show, and what would raise it.",
  },
  {
    title: "Share your certificate",
    text: "Post it on LinkedIn and anywhere else. Employers searching there can check it's genuine in one click.",
  },
  {
    title: "Employers see why you fit",
    text: "Apply on Sirius and your score goes with you. Employers see you ranked, with the reason, and message you here.",
  },
];

const SKILLS = [
  { name: "SQL", v: 90 },
  { name: "Excel", v: 85 },
  { name: "Communication", v: 70 },
  { name: "Python", v: 60 },
];

const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

function Frame({ step, t }: { step: number; t: number }) {
  return (
    <div className="glass-sheet relative h-full overflow-hidden p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="ml-3 font-mono text-[11px] text-slate-light">srmaps.co.za</span>
      </div>
      {step === 0 && <Upload t={t} />}
      {step === 1 && <Score t={t} />}
      {step === 2 && <Share t={t} />}
      {step === 3 && <Employer t={t} />}
    </div>
  );
}

function Upload({ t }: { t: number }) {
  const scan = ease(t);
  return (
    <div>
      <p className="text-xs text-slate">Check my CV · Junior data analyst</p>
      <div className="relative mt-4 overflow-hidden rounded-2xl bg-white/[0.06] p-5">
        <p className="font-medium">Pearl_M_CV.pdf</p>
        <div className="mt-4 space-y-2.5" aria-hidden="true">
          {[92, 70, 84, 55, 78, 64, 88, 40].map((wd, i) => (
            <div key={i} className="h-2 rounded-full bg-white/10" style={{ width: `${wd}%` }} />
          ))}
        </div>
        <div
          className="pointer-events-none absolute inset-x-0 h-12 bg-gradient-to-b from-transparent via-jacaranda/30 to-transparent"
          style={{ top: `${scan * 100 - 10}%` }}
          aria-hidden="true"
        />
      </div>
      <p className="mt-4 text-sm text-slate">{scan < 1 ? "Reading your CV…" : "Done. 14 skills found."}</p>
    </div>
  );
}

function Score({ t }: { t: number }) {
  const k = ease(t * 1.4);
  const score = Math.round(72 * k);
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div>
      <div className="flex items-center gap-5">
        <svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
          <circle cx="46" cy="46" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
          <circle cx="46" cy="46" r={r} fill="none" stroke="#8B7BF0" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(c * score) / 100} ${c}`} transform="rotate(-90 46 46)" />
          <text x="46" y="52" textAnchor="middle" fontSize="20" fontWeight="600" fill="currentColor">{score}%</text>
        </svg>
        <div>
          <p className="font-display text-lg font-semibold">Pearl M.</p>
          <p className="text-sm text-slate">ready for Junior data analyst</p>
        </div>
      </div>
      <ul className="mt-5 space-y-3">
        {SKILLS.map((s, i) => (
          <li key={s.name}>
            <div className="mb-1 flex justify-between text-sm">
              <span>{s.name}</span>
              <span className="text-slate">{Math.round(s.v * ease(t * 1.4 - i * 0.08))}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10">
              <div className={`h-full rounded-full ${s.v >= 70 ? "bg-emerald-400" : "bg-brass"}`} style={{ width: `${s.v * ease(t * 1.4 - i * 0.08)}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-5 rounded-2xl bg-white/[0.06] px-4 py-3 text-sm" style={{ opacity: ease(t * 2 - 1) }}>
        Next step: add one dashboard project. It takes you to about 80%.
      </p>
    </div>
  );
}

function Share({ t }: { t: number }) {
  const k = ease(t * 1.3);
  return (
    <div className="space-y-4">
      <div className="paper-light rounded-2xl bg-[#FBF8F1] p-4 text-ink" style={{ transform: `translateY(${(1 - k) * 14}px)`, opacity: 0.4 + k * 0.6 }}>
        <p className="text-[10px] uppercase tracking-[0.18em] text-slate">Sirius readiness certificate</p>
        <p className="mt-1 font-display text-lg font-semibold">Pearl M.</p>
        <p className="text-sm text-slate">72% ready · Junior data analyst</p>
      </div>
      <div className="rounded-2xl bg-white/[0.06] p-4" style={{ opacity: ease(t * 2 - 0.6), transform: `translateY(${(1 - ease(t * 2 - 0.6)) * 16}px)` }}>
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-500/30 text-sm font-semibold">PM</span>
          <div>
            <p className="text-sm font-medium">Pearl M. shared a certificate</p>
            <p className="text-xs text-slate-light">on LinkedIn</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate">Checked my CV with Sirius: 72% ready for data analyst roles. Working on the next 8%.</p>
        <p className="mt-3 text-xs text-jacaranda-dark">Verify on srmaps.co.za →</p>
      </div>
    </div>
  );
}

function Employer({ t }: { t: number }) {
  const k = ease(t * 1.5);
  const rows = [
    { n: "Pearl M.", s: 72, me: true },
    { n: "Lerato K.", s: 65 },
    { n: "Sipho N.", s: 58 },
  ];
  return (
    <div>
      <p className="text-xs text-slate">Kopano Logistics · Junior data analyst · 3 applicants</p>
      <ul className="mt-4 space-y-2">
        {rows.map((r, i) => (
          <li
            key={r.n}
            className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm ${r.me ? "bg-jacaranda/25 ring-1 ring-jacaranda/50" : "bg-white/[0.05]"}`}
            style={{ opacity: Math.min(1, k * 1.4 - i * 0.15 + 0.2) }}
          >
            <span><span className="mr-3 text-slate-light">{i + 1}</span>{r.n}</span>
            <span className="font-display font-semibold">{r.s}%</span>
          </li>
        ))}
      </ul>
      <div
        className="ml-auto mt-5 max-w-[85%] rounded-3xl rounded-br-lg bg-jacaranda/40 px-4 py-3 text-sm"
        style={{ opacity: ease(t * 2.2 - 1.1), transform: `translateY(${(1 - ease(t * 2.2 - 1.1)) * 12}px)` }}
      >
        Hi Pearl, thanks for applying. Can you come in for an interview on Friday?
      </div>
    </div>
  );
}

export function StoryScroll() {
  const section = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    const apply = () => setLive(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!live) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = section.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      setProgress(Math.min(1, Math.max(0, -r.top / Math.max(1, total))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [live]);

  const heading = (
    <div className="max-w-xl">
      <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">From CV to hired</h2>
      <p className="mt-3 leading-relaxed text-slate">One readiness score follows you from your first check to the employer&apos;s shortlist.</p>
    </div>
  );

  if (!live) {
    return (
      <section aria-labelledby="story" className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
        <div id="story">{heading}</div>
        <ol className="mt-10 space-y-10">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <p className="text-sm text-slate-light">0{i + 1}</p>
              <h3 className="mt-1 font-display text-xl font-semibold">{s.title}</h3>
              <p className="mt-1 max-w-md text-slate">{s.text}</p>
              <div className="mt-4 h-[360px]">
                <Frame step={i} t={1} />
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  const n = STEPS.length;
  const pos = progress * n;
  const step = Math.min(n - 1, Math.floor(pos));
  const t = pos - step;

  return (
    <section ref={section} aria-labelledby="story" className="relative" style={{ height: `${n * 85 + 60}vh` }}>
      <div className="sticky top-0 flex h-screen items-center">
        <div className="mx-auto grid w-full max-w-5xl items-center gap-12 px-6 md:grid-cols-[1fr_1.05fr]">
          <div>
            <div id="story">{heading}</div>
            <ol className="mt-10 space-y-6">
              {STEPS.map((s, i) => (
                <li key={s.title} className={`border-l-2 pl-5 transition-colors duration-300 ${i === step ? "border-jacaranda" : "border-white/10"}`}>
                  <h3 className={`font-display text-lg font-semibold transition-colors duration-300 ${i === step ? "text-ink" : "text-slate-light"}`}>{s.title}</h3>
                  <p className={`mt-1 text-sm leading-relaxed transition-all duration-300 ${i === step ? "max-h-24 text-slate opacity-100" : "max-h-0 overflow-hidden opacity-0"}`}>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="h-[440px]">
            <Frame step={step} t={t} />
          </div>
        </div>
      </div>
    </section>
  );
}
