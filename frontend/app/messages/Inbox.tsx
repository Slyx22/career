"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { timeAgo, type Conversation, type Thread } from "@/lib/jobs";

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
}

export function Inbox() {
  const params = useSearchParams();
  const router = useRouter();
  const current = params.get("c");
  const [convos, setConvos] = useState<Conversation[] | null>(null);
  const [signedOut, setSignedOut] = useState(false);

  const loadInbox = useCallback(async () => {
    try {
      const r = await fetch("/api/messages", { cache: "no-store" });
      if (r.status === 401) return setSignedOut(true);
      setConvos((await r.json()).conversations || []);
    } catch {
      setConvos((c) => c ?? []);
    }
  }, []);

  useEffect(() => {
    loadInbox();
    const t = setInterval(loadInbox, 20_000);
    return () => clearInterval(t);
  }, [loadInbox]);

  if (signedOut) {
    return (
      <div className="glass-sheet mx-auto max-w-xl p-6 text-center">
        <p className="font-display text-lg font-semibold">Sign in to see your messages</p>
        <p className="mt-1 text-sm text-slate">Use the account button at the top right.</p>
      </div>
    );
  }
  if (!convos) return <div className="skeleton h-96" />;

  const open = (id: string) => router.push(`/messages?c=${encodeURIComponent(id)}`, { scroll: false });

  return (
    <div className="grid gap-4 md:grid-cols-[320px_minmax(0,1fr)]">
      <aside className={`glass-sheet p-2 ${current ? "hidden md:block" : ""}`} aria-label="Conversations">
        {convos.length === 0 && !current && (
          <p className="p-5 text-center text-sm text-slate">
            No messages yet. Employers can message you about jobs you&apos;ve applied for, and you can reply here.
          </p>
        )}
        <ul>
          {convos.map((c) => (
            <li key={c.application_id}>
              <button
                type="button"
                onClick={() => open(c.application_id)}
                className={`flex w-full gap-3 rounded-2xl p-3 text-left hover:bg-white/[0.06] ${current === c.application_id ? "lens" : ""}`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-jacaranda/25 text-sm font-semibold">{initials(c.title)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={`truncate text-sm ${c.unread ? "font-semibold text-ink" : "font-medium"}`}>{c.title}</span>
                    <span className="shrink-0 text-[11px] text-slate-light">{timeAgo(c.last_at)}</span>
                  </span>
                  <span className="block truncate text-xs text-slate">{c.job_title}</span>
                  <span className={`mt-0.5 block truncate text-xs ${c.unread ? "text-ink" : "text-slate-light"}`}>
                    {c.last_from_me && "You: "}{c.last_message}
                  </span>
                </span>
                {c.unread > 0 && <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500" aria-label={`${c.unread} unread`} />}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {current ? (
        <ThreadView key={current} id={current} onChange={loadInbox} />
      ) : (
        <div className="glass-sheet hidden items-center justify-center p-10 text-center text-sm text-slate md:flex">
          Pick a conversation to read it.
        </div>
      )}
    </div>
  );
}

function ThreadView({ id, onChange }: { id: string; onChange: () => void }) {
  const [t, setT] = useState<Thread | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/messages/${encodeURIComponent(id)}`, { cache: "no-store" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setError(d.error || "Couldn't load this conversation.");
    setT(d);
    onChange();
    window.dispatchEvent(new Event("sirius:inbox"));
  }, [id, onChange]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 10_000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [t?.messages.length]);

  async function send() {
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    setError("");
    const r = await fetch(`/api/messages/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    });
    const d = await r.json().catch(() => ({}));
    setSending(false);
    if (!r.ok) return setError(d.error || "Couldn't send.");
    setDraft("");
    load();
  }

  if (error && !t) return <div className="glass-sheet p-6 text-sm text-rose-300">{error}</div>;
  if (!t) return <div className="skeleton h-96" />;

  const other = t.role === "employer" ? t.applicant_name : t.company;
  return (
    <section className="glass-sheet flex min-h-[60vh] flex-col p-0" aria-label={`Conversation with ${other}`}>
      <header className="flex items-center gap-3 border-b border-line px-5 py-4">
        <Link href="/messages" className="text-slate md:hidden" aria-label="Back to conversations">←</Link>
        <div>
          <p className="font-display font-semibold">{other}</p>
          <p className="text-xs text-slate">{t.job_title}</p>
        </div>
      </header>

      {t.role === "applicant" && (
        <p className="mx-5 mt-4 rounded-2xl bg-brass/10 px-4 py-2.5 text-xs text-brass-dark">
          Never pay anyone to get a job, and don&apos;t share bank or ID details until you&apos;re sure the employer is real.
        </p>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4">
        {t.messages.length === 0 && (
          <p className="py-10 text-center text-sm text-slate">
            {t.role === "employer" ? `Start the conversation with ${t.applicant_name} about ${t.job_title}.` : "No messages yet."}
          </p>
        )}
        {t.messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-3xl px-4 py-2.5 text-sm ${m.mine ? "rounded-br-lg bg-jacaranda/40 text-ink" : "rounded-bl-lg bg-white/[0.08]"}`}>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className="mt-1 text-[11px] text-slate">
                {timeAgo(m.created_at)}
                {m.mine && m.read_at && " · Seen"}
              </p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>

      <div className="border-t border-line p-3">
        {t.can_send ? (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={2}
              maxLength={2000}
              placeholder={t.role === "employer" ? `Message ${t.applicant_name}` : `Reply to ${t.company}`}
              className="glass-field flex-1 resize-none px-4 py-2.5 text-sm"
              aria-label="Message"
            />
            <button type="submit" className="btn-primary" disabled={sending || !draft.trim()}>
              {sending ? "Sending…" : "Send"}
            </button>
          </form>
        ) : (
          <p className="px-2 py-1 text-sm text-slate">
            {t.reason === "applicant_signed_out"
              ? "This applicant wasn't signed in when they applied, so they can't get messages on Sirius. Use the email or phone on their application."
              : "You can reply once the employer messages you."}
          </p>
        )}
        {error && <p role="alert" className="mt-2 px-2 text-sm text-rose-300">{error}</p>}
      </div>
    </section>
  );
}
