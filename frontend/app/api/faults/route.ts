import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { engineFetch } from "@/lib/config";
import { verifiedUserId } from "@/lib/jobsServer";
import { FAULT_REPORT_TO } from "@/lib/site";

export const runtime = "nodejs";
export const maxDuration = 30;

// "Report a fault": emails the team from our Gmail and keeps a copy in the
// database so no report is lost if the email fails. The email is sent from
// here (Vercel) because the engine's host blocks outgoing email.
//
// Needs two Vercel environment variables:
//   GMAIL_USER          the Gmail address that sends (srmaps.co.za@gmail.com)
//   GMAIL_APP_PASSWORD  a Google "app password" for that address
// Without them, reports are still saved, just not emailed.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A little protection against someone flooding the inbox: at most 5
// reports a minute from one address (per server instance).
const recent = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const times = (recent.get(ip) || []).filter((t) => now - t < 60_000);
  times.push(now);
  recent.set(ip, times);
  return times.length > 5;
}

function clip(v: unknown, n: number) {
  return typeof v === "string" ? v.trim().slice(0, n) : "";
}

async function sendEmail(report: { message: string; email: string; page: string; userId: string | null; userAgent: string }) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !pass) return false;
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  const firstLine = report.message.split("\n")[0].slice(0, 70);
  await transport.sendMail({
    from: `"Sirius fault reports" <${user}>`,
    to: FAULT_REPORT_TO,
    replyTo: report.email || undefined,
    subject: `Fault report: ${firstLine}`,
    text: [
      report.message,
      "",
      "----",
      `Page: ${report.page || "not given"}`,
      `Reply to: ${report.email || "not given"}`,
      `Signed in: ${report.userId ? `yes (${report.userId})` : "no"}`,
      `Browser: ${report.userAgent || "unknown"}`,
      `Sent: ${new Date().toISOString()}`,
    ].join("\n"),
  });
  return true;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Could not read the report." }, { status: 400 });
  }
  // Bots fill in every field, including this hidden one. Pretend it worked.
  if (clip(body.company_fax, 50)) return NextResponse.json({ ok: true });

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (tooMany(ip)) {
    return NextResponse.json({ error: "Too many reports just now. Please wait a minute." }, { status: 429 });
  }

  const message = clip(body.message, 4000);
  if (message.length < 5) {
    return NextResponse.json({ error: "Tell us a little about what went wrong." }, { status: 400 });
  }
  const emailRaw = clip(body.email, 200);
  const email = EMAIL_RE.test(emailRaw) ? emailRaw : "";
  const page = clip(body.page, 300);
  const userAgent = clip(req.headers.get("user-agent"), 300);
  const userId = await verifiedUserId().catch(() => null);

  let emailed = false;
  try {
    emailed = await sendEmail({ message, email, page, userId, userAgent });
  } catch (err) {
    console.error("[faults] email failed:", (err as Error).message);
  }

  let saved = false;
  try {
    const r = await engineFetch("/api/jobs/faults", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, email, page, user_id: userId, user_agent: userAgent, emailed }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    saved = r.ok;
  } catch {
    /* engine asleep or down: the email still went */
  }

  if (!emailed && !saved) {
    return NextResponse.json(
      { error: `We couldn't send that just now. Please email ${FAULT_REPORT_TO} instead.` },
      { status: 503 }
    );
  }
  return NextResponse.json({ ok: true });
}
