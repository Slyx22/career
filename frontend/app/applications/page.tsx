import { MyApplications } from "./MyApplications";

export const metadata = { title: "My applications · Sirius" };

export default function ApplicationsPage() {
  return (
    <div>
      <main className="page-top mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="font-display text-2xl font-semibold">My applications</h1>
        <MyApplications />
      </main>
    </div>
  );
}
