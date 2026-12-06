import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AccountsOff from "@/components/players/AccountsOff";
import { Avatar } from "@/components/players/PlayerCard";
import RequestStatus from "@/components/players/RequestStatus";
import { ntrpLabel } from "@/lib/player-options";
import { requireUserId } from "@/lib/players";
import { getMessages, getRequest } from "@/lib/requests";
import { accountsEnabled } from "@/lib/supabase-server";
import { respondToRequest, sendMessage } from "../actions";

export const metadata: Metadata = { title: "Hit request", robots: { index: false } };

export default function RequestPage(props: PageProps<"/requests/[id]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <Link href="/requests" className="text-sm text-green-700 hover:underline">
        ← All requests
      </Link>
      <Suspense fallback={<div className="mt-4 h-64 animate-pulse rounded-xl bg-gray-100" />}>
        <Request params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Los_Angeles",
  });

async function Request({
  params,
  searchParams,
}: {
  params: PageProps<"/requests/[id]">["params"];
  searchParams: PageProps<"/requests/[id]">["searchParams"];
}) {
  if (!accountsEnabled()) return <div className="mt-4"><AccountsOff /></div>;
  const { id: raw } = await params;
  const id = Number(raw);
  const me = await requireUserId(`/requests/${raw}`);
  if (!Number.isSafeInteger(id)) notFound();
  const sp = await searchParams;

  const r = await getRequest(id, me);
  if (!r) notFound();
  const messages = r.status === "accepted" || r.status === "cancelled" ? await getMessages(id) : [];
  const name = r.other.display_name;

  const button = "rounded-full px-4 py-2 text-sm font-semibold";
  const action = (value: string, label: string, style: string) => (
    <form action={respondToRequest}>
      <input type="hidden" name="request_id" value={r.id} />
      <input type="hidden" name="action" value={value} />
      <button className={`${button} ${style}`}>{label}</button>
    </form>
  );

  return (
    <article className="mt-4 space-y-6">
      {sp.sent && (
        <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
          Request sent. {name} will see it next time they sign in. You&apos;ll be able to message each other once they say yes.
        </p>
      )}
      {sp.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {sp.error === "fast" ? "You're sending messages too fast. Try again in a bit." : "That didn't work. Please try again."}
        </p>
      )}

      <header className="flex items-center gap-4">
        <Link href={`/players/${r.other.id}`}>
          <Avatar name={name} url={r.other.avatar_url} size="lg" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight">
            {r.sent ? `You asked ${name} to hit` : `${name} wants to hit`}
          </h1>
          <p className="text-sm text-gray-600">
            <Link href={`/players/${r.other.id}`} className="hover:underline">{ntrpLabel(r.other.ntrp)}</Link> · sent {when(r.created_at)}
          </p>
        </div>
        <RequestStatus r={r} />
      </header>

      <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white text-sm">
        {r.proposed_when && <Row label="When">{r.proposed_when}</Row>}
        {r.court && (
          <Row label="Where">
            <Link href={`/courts/${r.court.slug}`} className="font-medium text-gray-900 hover:underline">
              {r.court.name ?? `Courts in ${r.court.city ?? "the area"}`}
            </Link>
          </Row>
        )}
        {r.message && <Row label="Message"><span className="whitespace-pre-line">{r.message}</span></Row>}
        {!r.proposed_when && !r.court && !r.message && <Row label="Message">Wants to hit sometime.</Row>}
      </dl>

      {r.status === "pending" && !r.sent && (
        <div className="flex flex-wrap items-center gap-3">
          {action("accept", "Sounds good", "bg-green-700 text-white hover:bg-green-800")}
          {action("decline", "No thanks", "border border-gray-300 text-gray-800 hover:bg-gray-50")}
          <p className="w-full text-xs text-gray-500">
            If you say yes, you can message each other here. Your email stays private either way.
            {" "}If you decline, {name} just sees that it didn&apos;t work out.
          </p>
        </div>
      )}
      {r.status === "pending" && r.sent && (
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <span>Waiting for {name} to reply.</span>
          {action("cancel", "Cancel request", "border border-gray-300 text-gray-800 hover:bg-gray-50")}
        </div>
      )}
      {r.status === "declined" && (
        <p className="text-sm text-gray-600">
          {r.sent ? `${name} can't make it this time.` : `You declined this request.`}{" "}
          <Link href="/players" className="font-semibold text-green-700 underline">Find other players</Link>
        </p>
      )}

      {(r.status === "accepted" || messages.length > 0) && (
        <section>
          <h2 className="text-lg font-semibold">Messages</h2>
          {r.status === "accepted" && (
            <p className="mt-1 text-sm text-gray-600">
              Work out a time and place. Meet at public courts, and don&apos;t share more personal info than you&apos;re comfortable with.
            </p>
          )}
          <ol className="mt-4 space-y-2">
            {messages.map((m) => {
              const mine = m.sender_id === me;
              return (
                <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                      mine ? "bg-green-700 text-white" : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <p className="whitespace-pre-line">{m.body}</p>
                    <p className={`mt-1 text-[11px] ${mine ? "text-green-100" : "text-gray-500"}`}>{when(m.created_at)}</p>
                  </div>
                </li>
              );
            })}
            {messages.length === 0 && <li className="text-sm text-gray-500">No messages yet. Say hi!</li>}
          </ol>

          {r.status === "accepted" ? (
            <form action={sendMessage} className="mt-4 flex gap-2">
              <input type="hidden" name="request_id" value={r.id} />
              <label htmlFor="body" className="sr-only">Message</label>
              <textarea
                id="body"
                name="body"
                required
                rows={2}
                maxLength={1000}
                placeholder={`Message ${name}`}
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/30"
              />
              <button className={`${button} self-end bg-green-700 text-white hover:bg-green-800`}>Send</button>
            </form>
          ) : (
            <p className="mt-4 text-sm text-gray-500">This request was cancelled, so messaging is closed.</p>
          )}
        </section>
      )}

      {r.status === "accepted" && (
        <div className="border-t border-gray-200 pt-4 text-sm">
          {action("cancel", "Call it off", "border border-gray-300 text-gray-700 hover:bg-gray-50")}
          <p className="mt-2 text-xs text-gray-500">
            Something wrong? You can block or report {name} from{" "}
            <Link href={`/players/${r.other.id}`} className="underline">their profile</Link>.
          </p>
        </div>
      )}
    </article>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3">
      <dt className="shrink-0 text-gray-500">{label}</dt>
      <dd className="text-right text-gray-900">{children}</dd>
    </div>
  );
}
