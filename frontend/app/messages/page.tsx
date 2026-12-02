import { Suspense } from "react";
import { Inbox } from "./Inbox";

export const metadata = { title: "Messages · Sirius" };

export default function MessagesPage() {
  return (
    <div>
      <main className="page-top mx-auto max-w-5xl px-4 sm:px-6">
        <h1 className="mb-5 font-display text-2xl font-semibold">Messages</h1>
        <Suspense fallback={<div className="skeleton h-96" />}>
          <Inbox />
        </Suspense>
      </main>
    </div>
  );
}
