// Supabase client for signed-in players (server only).
//
// Unlike the court data client in data.ts, this one carries the visitor's
// session from cookies, so the database's row level security decides what
// each player can see and change.
import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/**
 * Player accounts are on when the site has a database and ACCOUNTS_ENABLED
 * is "true". Without them (for example in sample-data mode) the account pages
 * explain how to turn them on, and nothing else changes.
 */
export function accountsEnabled(): boolean {
  return Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_PUBLISHABLE_KEY &&
      process.env.ACCOUNTS_ENABLED === "true",
  );
}

/** "Continue with Google" shows only once Google sign in is set up in Supabase. */
export function googleSignInEnabled(): boolean {
  return process.env.AUTH_GOOGLE_ENABLED === "true";
}

/** A new client per request; never share one between requests. */
export async function supabaseForRequest() {
  const store = await cookies();
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll(toSet) {
          try {
            for (const { name, value, options } of toSet) store.set(name, value, options);
          } catch {
            // Called from a Server Component, where cookies are read-only.
            // The proxy refreshes the session on the next request instead.
          }
        },
      },
    },
  );
}
