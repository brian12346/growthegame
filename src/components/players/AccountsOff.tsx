import Link from "next/link";

/** Shown on account pages when player accounts aren't turned on. */
export default function AccountsOff() {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
      <h2 className="font-semibold">Player accounts aren&apos;t turned on here</h2>
      <p className="mt-1">
        Accounts need the Grow the Game database. If you&apos;re running the site
        locally with the sample data, everything else still works. See{" "}
        <a
          className="underline"
          href="https://github.com/brian12346/growthegame/blob/main/docs/player-accounts.md"
        >
          docs/player-accounts.md
        </a>{" "}
        to set them up.
      </p>
      <Link href="/courts" className="mt-3 inline-block font-semibold underline">
        Find courts instead
      </Link>
    </div>
  );
}
