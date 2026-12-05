import type { ReactNode } from "react";
import { POLICY_UPDATED } from "@/lib/site";

/** Simple readable layout for the privacy policy and terms. */
export default function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-gray-500">Last updated {POLICY_UPDATED}</p>
      <div className="mt-8 space-y-4 leading-relaxed text-gray-800 [&_a]:text-green-700 [&_a]:underline [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-gray-900 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </main>
  );
}
