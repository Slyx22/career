import { Suspense } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Inbox } from "./Inbox";

export const metadata = { title: "Messages · Sirius" };

export default function MessagesPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-5xl px-4 sm:px-6">
        <h1 className="mb-5 font-display text-2xl font-semibold">Messages</h1>
        <Suspense fallback={<div className="skeleton h-96" />}>
          <Inbox />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
