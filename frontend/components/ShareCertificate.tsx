"use client";

import { useEffect, useState } from "react";
import { CertificateVerification } from "@/lib/types";
import {
  facebookUrl,
  linkedInAddToProfileUrl,
  linkedInPostUrl,
  shareText,
  shareTitle,
  verifyUrl,
  whatsAppUrl,
  xUrl,
} from "@/lib/certificate";
import { track } from "@/lib/track";

const btn =
  "focus-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white/[0.14]";
const primary = "btn-primary";

export function ShareCertificate({ cert }: { cert: CertificateVerification }) {
  const id = cert.certificate_id ?? "";
  const link = verifyUrl(id);
  const [copied, setCopied] = useState(false);
  const shared = (channel: string) => () => track("share_clicked", { careerLabel: cert.career, detail: channel });

  async function copyLink() {
    track("share_clicked", { careerLabel: cert.career, detail: "copy_link" });
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link:", link);
    }
  }

  async function nativeShare() {
    track("share_clicked", { careerLabel: cert.career, detail: "native_share" });
    try {
      await navigator.share({ title: shareTitle(cert), text: shareText(cert), url: link });
    } catch {
      /* cancelled */
    }
  }

  // Decided after mounting, so the server and browser render the same HTML.
  const [canNativeShare, setCanNativeShare] = useState(false);
  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  return (
    <div className="glass-sheet p-6 sm:p-8">
      <h2 className="font-display text-xl font-semibold tracking-tight">Get found, even when you&apos;re not on Sirius</h2>
      <p className="mt-1 text-sm text-slate">
        Put your certificate where employers already look. The more places it sits, the more chances you have of being
        found.
      </p>

      <ul className="mt-5 grid gap-3 sm:grid-cols-3">
        {[
          ["Employers search everywhere", "Recruiters look for people on LinkedIn and other sites, not only on job boards."],
          ["They know Sirius", "Employers who hire through Sirius search other platforms too. A Sirius certificate tells them what you can do."],
          ["Proof in one click", "Anyone can check it’s genuine from the link. It shows your name, career, score and dates, never your CV."],
        ].map(([t, d]) => (
          <li key={t} className="rounded-2xl bg-white/[0.06] p-4">
            <p className="text-sm font-semibold">{t}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate">{d}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <a className={primary} href={linkedInAddToProfileUrl(cert)} onClick={shared("linkedin_profile")} target="_blank" rel="noopener noreferrer">
          Add to LinkedIn profile
        </a>
        <a className={btn} href={linkedInPostUrl(id)} onClick={shared("linkedin_post")} target="_blank" rel="noopener noreferrer">
          Post on LinkedIn
        </a>
        <a className={btn} href={whatsAppUrl(cert)} onClick={shared("whatsapp")} target="_blank" rel="noopener noreferrer">
          Share on WhatsApp
        </a>
        <a className={btn} href={facebookUrl(id)} onClick={shared("facebook")} target="_blank" rel="noopener noreferrer">
          Share on Facebook
        </a>
        <a className={btn} href={xUrl(cert)} onClick={shared("x")} target="_blank" rel="noopener noreferrer">
          Share on X
        </a>
        <button type="button" className={btn} onClick={copyLink}>
          {copied ? "Link copied ✓" : "Copy link"}
        </button>
        {canNativeShare && (
          <button type="button" className={`${btn} sm:col-span-2`} onClick={nativeShare}>
            More sharing options&hellip;
          </button>
        )}
      </div>

      <h3 className="mt-7 text-sm font-semibold text-slate">Download</h3>
      <div className="mt-2 flex flex-wrap gap-3">
        <a className={btn} href={`/api/certificate/${encodeURIComponent(id)}/pdf`} onClick={shared("download_pdf")}>
          PDF certificate
        </a>
        <a className={btn} href={`/api/certificate/${encodeURIComponent(id)}/image?shape=square`} onClick={shared("download_square")}>
          Image for posts and status
        </a>
        <a className={btn} href={`/api/certificate/${encodeURIComponent(id)}/image?shape=wide`} onClick={shared("download_wide")}>
          Wide image
        </a>
      </div>
      <p className="mt-5 text-xs text-slate">
        Tip: on LinkedIn, &ldquo;Add to profile&rdquo; puts it under Licenses &amp; certifications with a link back to
        this verification page.
      </p>
    </div>
  );
}
