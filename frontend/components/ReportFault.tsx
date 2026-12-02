"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** "Report a fault" link and the small form it opens. Reports are emailed
 * to the Sirius team. */
export function ReportFault({ className = "" }: { className?: string }) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    setOpen(false);
    if (state === "sent") {
      setState("idle");
      setMessage("");
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (message.trim().length < 5) {
      setError("Tell us a little about what went wrong.");
      return;
    }
    setState("sending");
    try {
      const r = await fetch("/api/faults", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, email, page: pathname, company_fax: trap }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "Couldn't send that. Please try again.");
      setState("sent");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`focus-ring rounded-full px-3 py-1.5 hover:text-ink ${className}`}>
        Report a fault
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="fault-title"
            className="glass-sheet glass-popover w-full max-w-md p-5 text-left sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {state === "sent" ? (
              <div className="py-4 text-center">
                <p className="font-display text-lg font-semibold text-ink">Thanks, it&apos;s sent</p>
                <p className="mt-1 text-sm text-slate">
                  The Sirius team will look into it.{email ? " We'll email you if we need more detail." : ""}
                </p>
                <button type="button" onClick={close} className="btn-primary mt-5">
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={send}>
                <div className="flex items-start justify-between gap-3">
                  <h2 id="fault-title" className="font-display text-lg font-semibold text-ink">
                    Report a fault
                  </h2>
                  <button type="button" onClick={close} aria-label="Close" className="-mr-1 -mt-1 rounded-full p-1.5 text-slate hover:text-ink">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
                <p className="mt-1 text-sm text-slate">Something broken or confusing? Tell us and it goes straight to the team.</p>

                <label htmlFor="fault-message" className="mb-1.5 mt-4 block text-sm font-medium text-ink">
                  What went wrong?
                </label>
                <textarea
                  id="fault-message"
                  ref={box}
                  rows={5}
                  maxLength={4000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="glass-field px-4 py-3 text-[15px]"
                  placeholder="e.g. I pressed Apply on the Kopano job and nothing happened."
                />

                <label htmlFor="fault-email" className="mb-1.5 mt-3 block text-sm font-medium text-ink">
                  Your email <span className="font-normal text-slate">optional, so we can reply</span>
                </label>
                <input
                  id="fault-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="glass-field px-4 py-3 text-[15px]"
                  autoComplete="email"
                />

                {/* Hidden from people; bots fill it in. */}
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={trap}
                  onChange={(e) => setTrap(e.target.value)}
                  className="absolute -left-[9999px] h-0 w-0 opacity-0"
                  name="company_fax"
                />

                <p className="mt-3 text-xs text-slate-light">
                  We also note this page ({pathname}) and your browser type to help find the fault.
                </p>
                {error && (
                  <p role="alert" className="mt-3 text-sm text-rose-300">
                    {error}
                  </p>
                )}
                <div className="mt-4 flex justify-end gap-2">
                  <button type="button" onClick={close} className="glass btn-glass">
                    Cancel
                  </button>
                  <button type="submit" disabled={state === "sending"} className="btn-primary">
                    {state === "sending" ? "Sending…" : "Send"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
