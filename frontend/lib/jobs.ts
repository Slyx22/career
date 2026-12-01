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
};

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
