import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AccountsOff from "@/components/players/AccountsOff";
import { Avatar } from "@/components/players/PlayerCard";
import RequestStatus from "@/components/players/RequestStatus";
import { ntrpLabel } from "@/lib/player-options";
import { requireUserId } from "@/lib/players";
import { getRequests, type HitRequest } from "@/lib/requests";
import { accountsEnabled } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Hit requests", robots: { index: false } };

export default function RequestsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight">Hit requests</h1>
      <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-xl bg-gray-100" />}>
        <Inbox />
      </Suspense>
    </main>
  );
}

async function Inbox() {
  if (!accountsEnabled()) return <div className="mt-6"><AccountsOff /></div>;
  const me = await requireUserId("/requests");
  const all = await getRequests(me);

  const waiting = all.filter((r) => r.status === "pending" && !r.sent);
  const on = all.filter((r) => r.status === "accepted");
  const sent = all.filter((r) => r.status === "pending" && r.sent);
  const past = all.filter((r) => r.status === "declined" || r.status === "cancelled");

  if (all.length === 0) {
    return (
      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 text-gray-600">
        <p>No requests yet.</p>
        <p className="mt-1 text-sm">
          Find someone at your level on{" "}
          <Link href="/players" className="font-semibold text-green-700 underline">Find players</Link>{" "}
          and ask them to hit.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-8">
      <Section title="Waiting for you" rows={waiting} empty="Nothing to answer right now." />
      <Section title="Matches" rows={on} empty="Accepted requests show up here, so you can message each other." />
      <Section title="Sent" rows={sent} />
      <Section title="Past" rows={past} muted />
    </div>
  );
}

function Section({ title, rows, empty, muted }: { title: string; rows: HitRequest[]; empty?: string; muted?: boolean }) {
  if (rows.length === 0 && !empty) return null;
  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">{empty}</p>
      ) : (
        <ul className={`mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white ${muted ? "opacity-70" : ""}`}>
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/requests/${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                <Avatar name={r.other.display_name} url={r.other.avatar_url} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold text-gray-900">{r.other.display_name}</span>
                    <span className="text-xs text-green-800">{ntrpLabel(r.other.ntrp)}</span>
                  </div>
                  <p className="truncate text-sm text-gray-600">
                    {[r.proposed_when, r.court?.name, r.message].filter(Boolean).join(" · ") || "Wants to hit"}
                  </p>
                </div>
                <RequestStatus r={r} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
