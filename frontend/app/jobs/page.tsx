import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { JobSearch } from "./JobSearch";

export const metadata = {
  title: "Jobs · Sirius",
  description: "Search jobs and apply on Sirius. Your CV is scored against every job you apply for.",
};

export default function JobsPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-6xl px-4 sm:px-6">
        <JobSearch />
      </main>
      <Footer />
    </div>
  );
}
