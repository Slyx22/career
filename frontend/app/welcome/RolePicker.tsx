"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Role = "seeker" | "employer" | "cv_only";

const CHOICES: { role: Role; title: string; text: string; icon: React.ReactNode }[] = [
  {
    role: "seeker",
    title: "I'm looking for work",
    text: "Check your CV, get your certificate to share, then find jobs that match.",
    icon: <path d="M10 6V5a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v1M4 7h16v12H4zM4 12h16" />,
  },
  {
    role: "employer",
    title: "I'm hiring",
    text: "Post jobs free and get applicants ranked, with the reason for every rank.",
    icon: <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4" />,
  },
  {
    role: "cv_only",
    title: "Just checking my CV",
    text: "See how ready you are for a career and what would raise your score.",
    icon: <path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" />,
  },
];

export function RolePicker({ next, changing }: { next: string | null; changing: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Role | null>(null);
  const [error, setError] = useState("");

  async function pick(role: Role) {
    setBusy(role);
    setError("");
    try {
      const r = await fetch("/api/me/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!r.ok) throw new Error();
      // Employers go to the employer section; everyone else checks their CV first.
      const dest = next && !changing ? next : role === "employer" ? "/employers" : "/analyze";
      router.push(dest);
      router.refresh();
    } catch {
      setError("Couldn't save that. Try again.");
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="welcome-title" className="mx-auto max-w-3xl">
      <h1 id="welcome-title" className="text-center font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        What brings you to Sirius?
      </h1>
      <p className="mt-2 text-center text-slate">We&apos;ll remember your answer. You can change it later.</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {CHOICES.map((c) => (
          <button
            key={c.role}
            type="button"
            onClick={() => pick(c.role)}
            disabled={busy !== null}
            className="glass-sheet focus-ring group flex flex-col items-start gap-3 p-5 text-left transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-jacaranda/20 text-jacaranda-dark">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {c.icon}
              </svg>
            </span>
            <span className="font-display text-lg font-semibold">{c.title}</span>
            <span className="text-sm leading-relaxed text-slate">{c.text}</span>
            <span className="mt-auto pt-2 text-sm font-medium text-jacaranda-dark">
              {busy === c.role ? "Saving…" : "Continue →"}
            </span>
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 text-center text-sm text-rose-300">{error}</p>}
    </section>
  );
}
