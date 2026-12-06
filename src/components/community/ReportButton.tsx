"use client";

import { useActionState, useState } from "react";
import { reportContent, type ActionResult } from "@/app/courts/community-actions";
import { REPORT_REASONS } from "@/lib/review-options";

/** "Report" link that opens a short form under it. */
export default function ReportButton({ kind, id, slug }: { kind: "review" | "photo"; id: number; slug: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionResult, FormData>(reportContent, {});

  if (state.ok) return <span className="text-xs text-gray-500">Thanks, we&apos;ll take a look.</span>;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-gray-500 hover:text-red-700 hover:underline">
        Report
      </button>
    );
  }
  return (
    <form action={action} className="mt-2 w-full space-y-2 rounded-lg bg-chalk p-3 text-sm">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="slug" value={slug} />
      <p className="font-semibold text-ink">What&apos;s wrong with this {kind}?</p>
      <div className="space-y-1">
        {Object.entries(REPORT_REASONS).map(([value, label]) => (
          <label key={value} className="flex items-center gap-2">
            <input type="radio" name="reason" value={value} required />
            {label}
          </label>
        ))}
      </div>
      <input
        name="details"
        maxLength={500}
        placeholder="Anything we should know? (optional)"
        className="block w-full rounded border border-gray-300 px-2 py-1"
      />
      <div className="flex items-center gap-3">
        <button disabled={pending} className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">
          {pending ? "Sending…" : "Send report"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-gray-500 hover:underline">
          Cancel
        </button>
        {state.error && <span className="text-xs text-red-700">{state.error}</span>}
      </div>
    </form>
  );
}
