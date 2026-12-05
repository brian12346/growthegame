import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AccountsOff from "@/components/players/AccountsOff";
import { safeNext } from "@/lib/safe-next";
import { accountsEnabled, googleSignInEnabled } from "@/lib/supabase-server";
import { signInWithEmail, signInWithGoogle } from "./actions";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

const ERRORS: Record<string, string> = {
  email: "That doesn't look like an email address.",
  rate: "Too many sign in emails were sent. Please wait a few minutes and try again.",
  send: "We couldn't send the email. Please try again.",
  google: "Google sign in didn't work. Please try again or use email.",
  link: "That sign in link has expired or was already used. Send yourself a new one.",
  off: "Player accounts aren't turned on yet.",
};

export default function SignInPage(props: PageProps<"/signin">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-10">
      <h1 className="text-2xl font-bold tracking-tight">Sign in to find hitting partners</h1>
      <p className="mt-2 text-gray-600">
        Make a player profile, pick your home courts and find people at your
        level to play with. Free, and your email is never shown to anyone.
      </p>
      <Suspense fallback={<div className="mt-8 h-40 animate-pulse rounded-xl bg-gray-100" />}>
        <SignInForms searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function SignInForms({ searchParams }: { searchParams: PageProps<"/signin">["searchParams"] }) {
  if (!accountsEnabled()) {
    return (
      <div className="mt-8">
        <AccountsOff />
      </div>
    );
  }
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  if (sp.sent) {
    return (
      <div className="mt-8 rounded-xl border border-green-200 bg-green-50 p-5 text-green-900">
        <h2 className="font-semibold">Check your email</h2>
        <p className="mt-1 text-sm">
          We sent you a sign in link. Open it on this device to finish signing in.
          It can take a minute, and it may land in spam.
        </p>
        <a href={`/signin?next=${encodeURIComponent(next)}`} className="mt-3 inline-block text-sm underline">
          Use a different email
        </a>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {googleSignInEnabled() && (
        <>
          <form action={signInWithGoogle}>
            <input type="hidden" name="next" value={next} />
            <button className="flex w-full items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2.5 font-semibold text-gray-800 shadow-sm hover:bg-gray-50">
              <GoogleLogo />
              Continue with Google
            </button>
          </form>
          <div className="flex items-center gap-3 text-xs uppercase text-gray-400">
            <span className="h-px flex-1 bg-gray-200" /> or <span className="h-px flex-1 bg-gray-200" />
          </div>
        </>
      )}

      <form action={signInWithEmail} className="space-y-3">
        <input type="hidden" name="next" value={next} />
        <label className="block text-sm font-medium text-gray-700" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/30"
        />
        <button className="w-full rounded-full bg-green-700 px-4 py-2.5 font-semibold text-white hover:bg-green-800">
          Email me a sign in link
        </button>
        <p className="text-xs text-gray-500">No password needed. New here? This creates your account.</p>
      </form>
      <p className="text-xs text-gray-500">
        By signing in you agree to our{" "}
        <Link href="/terms" className="underline">terms</Link> and{" "}
        <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 48 48">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
