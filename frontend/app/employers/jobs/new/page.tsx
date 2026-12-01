import { EmployerShell } from "@/components/EmployerShell";
import { PostJobForm } from "./PostJobForm";

export const metadata = { title: "Post a job · Sirius" };
export const dynamic = "force-dynamic";

export default function NewJobPage() {
  return (
    <EmployerShell redirect="/employers/jobs/new">
      <h1 className="mb-5 text-center font-display text-2xl font-semibold">Post a job</h1>
      <PostJobForm />
    </EmployerShell>
  );
}
