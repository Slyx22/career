// Shared types for Sirius jobs. Safe to import from client components;
// server helpers live in lib/jobsServer.ts.
import type { SkillBreakdownItem } from "@/lib/types";

export type JobType = "learnership" | "internship" | "graduate" | "entry" | "experienced";

export type PublicJob = {
  id: string;
  company: string;
  title: string;
  description: string;
  location: string;
  job_type: JobType;
  job_type_label: string;
  family: string;
  skills: string[];
  salary: string | null;
  closes_on: string | null;
  status: string;
  created_at: string;
  website?: string | null;
  pay_min?: number | null;
  pay_max?: number | null;
  pay_period?: string | null;
  employment_types?: string[];
  work_setting?: "onsite" | "hybrid" | "remote" | null;
  work_setting_label?: string | null;
  benefits?: string[];
  sections?: { key: string; title: string; text: string }[];
  /** Set when the employer takes applications on their own site. */
  apply_url?: string | null;
};

export type Organisation = { company: string; website: string; location: string; saved: boolean };

export type EmployerJob = PublicJob & {
  career_slug: string;
  certifications: string[];
  auto_apply_bar: number;
  applicant_count?: number;
  auto_count?: number;
};

export type ApplicationStatus = "new" | "shortlisted" | "not_a_fit" | "hired";

export type Application = {
  id: string;
  job_id: string;
  first_name: string;
  surname: string;
  email: string;
  phone: string | null;
  score: number;
  breakdown: SkillBreakdownItem[];
  cv_text: string;
  source: "manual" | "auto";
  status: ApplicationStatus;
  created_at: string;
};

export type CareerSuggestion = {
  slug: string;
  name: string;
  family: string;
  skills: string[];
};

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  new: "New",
  shortlisted: "Shortlisted",
  not_a_fit: "Not a fit",
  hired: "Hired",
};

export type NoteKind = "applied" | "auto_applied" | "viewed" | "shortlisted" | "not_a_fit" | "hired";

export type Notification = {
  id: string;
  application_id: string;
  kind: NoteKind;
  source: "manual" | "auto";
  company: string;
  job_title: string;
  read_at: string | null;
  created_at: string;
};

export type MyApplication = {
  id: string;
  job_id: string;
  analysis_id: string;
  score: number;
  source: "manual" | "auto";
  status: ApplicationStatus;
  created_at: string;
  viewed_at: string | null;
  job_title: string;
  company: string;
  location: string;
  job_status: string;
  /** Auto-apply only: why this job was picked. */
  match_reasons?: MatchReason[] | null;
};

/** Indeed-style wording for each update. */
export function noteText(n: Pick<Notification, "kind" | "company" | "job_title">): string {
  switch (n.kind) {
    case "applied":
      return `You applied for ${n.job_title} at ${n.company}`;
    case "auto_applied":
      return `Auto-apply sent your CV for ${n.job_title} at ${n.company}`;
    case "viewed":
      return `${n.company} reviewed your application for ${n.job_title}`;
    case "shortlisted":
      return `${n.company} shortlisted you for ${n.job_title}`;
    case "not_a_fit":
      return `${n.company} went with other applicants for ${n.job_title}. See how to get closer next time.`;
    case "hired":
      return `${n.company} hired you for ${n.job_title}. Congratulations!`;
  }
}

export function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export type Conversation = {
  application_id: string;
  role: "employer" | "applicant";
  title: string; // the other side: applicant's name, or the company
  job_title: string;
  last_message: string;
  last_from_me: boolean;
  last_at: string;
  unread: number;
};

export type Thread = {
  application_id: string;
  role: "employer" | "applicant";
  company: string;
  job_title: string;
  applicant_name: string;
  can_send: boolean;
  reason: "applicant_signed_out" | "employer_first" | null;
  messages: { id: string; mine: boolean; body: string; created_at: string; read_at: string | null }[];
};

// Saved CVs and auto-apply (see python-engine/app/jobs/auto_apply.py).
export type AutoApplyStatus = {
  enabled: boolean;
  families: string[];
  provinces: string[];
  remote: boolean;
  cv_id: string | null;
  email: string;
  phone: string;
  ready: boolean;
  max_picks: number;
  cap: number;
  all_families: string[];
  provinces_all: string[];
  cvs: SavedCv[];
  career_family?: string | null;
  is_pick?: boolean;
};
export type SavedCv = {
  id: string;
  first_name: string;
  surname: string;
  filename: string;
  careers: string[];
  first_line: string;
  created_at: string;
  updated_at: string;
};

export type MatchReason = { kind: "location" | "industry" | "skills" | "education"; title: string; detail: string; items?: string[] };

export type RankedCv = SavedCv & { score: number; strengths: string[] };
