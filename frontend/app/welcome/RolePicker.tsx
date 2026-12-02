"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { smoothNavigate } from "@/lib/navigate";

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

export function RolePicker({ next, changing, userId }: { next: string | null; changing: boolean; userId: string }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Role | null>(null);

  const destFor = (role: Role) => (next && !changing ? next : role === "employer" ? "/employers" : "/analyze");

  // Get both possible next pages ready, so the move is instant.
  useEffect(() => {
    router.prefetch("/analyze");
    router.prefetch("/employers");
    if (next) router.prefetch(next);
  }, [router, next]);

  function pick(role: Role) {
    setPicked(role);
    // Remember the answer in this browser right away, so the next page
    // knows it even before the engine has saved it.
    if (userId) {
      document.cookie = `sr_role_${userId}=${role}; path=/; max-age=31536000; samesite=lax; secure`;
    }
    // Save in the background; keepalive lets it finish after we move on.
    fetch("/api/me/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
      keepalive: true,
    }).catch(() => {});
    smoothNavigate(router, destFor(role));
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
            disabled={picked !== null}
            className={`glass-sheet focus-ring group flex flex-col items-start gap-3 p-5 text-left transition duration-200 hover:-translate-y-0.5 ${picked && picked !== c.role ? "opacity-50" : ""} ${picked === c.role ? "ring-1 ring-jacaranda/60" : ""}`}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-jacaranda/20 text-jacaranda-dark">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {c.icon}
              </svg>
            </span>
            <span className="font-display text-lg font-semibold">{c.title}</span>
            <span className="text-sm leading-relaxed text-slate">{c.text}</span>
            <span className="mt-auto pt-2 text-sm font-medium text-jacaranda-dark">
              {picked === c.role ? "Saved ✓" : "Continue →"}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
