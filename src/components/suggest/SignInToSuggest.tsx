import Link from "next/link";

/** Shown instead of a suggestion form to visitors who can't send one yet. */
export default function SignInToSuggest({
  accounts,
  next,
  osmEditUrl,
}: {
  accounts: boolean;
  next: string;
  osmEditUrl: string;
}) {
  return (
    <div className="rounded-xl border border-court/10 bg-chalk p-5 text-sm text-ink">
      {accounts ? (
        <>
          <h2 className="font-semibold">Sign in to send a suggestion</h2>
          <p className="mt-1 text-gray-700">
            It&apos;s free. Signing in keeps out spam and lets us credit you for making the map better.
          </p>
          <Link
            href={`/signin?next=${encodeURIComponent(next)}`}
            className="mt-3 inline-block rounded-full bg-court px-4 py-2 font-semibold text-white hover:bg-court-700"
          >
            Sign in
          </Link>
        </>
      ) : (
        <>
          <h2 className="font-semibold">Suggestions need player accounts, which aren&apos;t on here</h2>
          <p className="mt-1 text-gray-700">
            You can still fix the map at the source: our courts come from OpenStreetMap, and edits there show
            up here after the next data refresh.
          </p>
        </>
      )}
      <p className="mt-4 text-xs text-gray-600">
        Comfortable editing maps?{" "}
        <a href={osmEditUrl} target="_blank" rel="noreferrer" className="font-semibold underline">
          Edit it on OpenStreetMap
        </a>{" "}
        and everyone who uses open map data benefits.
      </p>
    </div>
  );
}
