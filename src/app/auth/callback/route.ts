// Where Google and email sign in links land. Swaps the one-time code in the
// URL for a session cookie, then sends the player on (to set up their profile
// if they don't have one yet).
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/safe-next";
import { accountsEnabled, supabaseForRequest } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNext(params.get("next"));
  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/signin?next=${encodeURIComponent(next)}&error=${reason}`, request.url));

  if (!accountsEnabled()) return fail("off");
  const supabase = await supabaseForRequest();

  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  // Google, or the default email template: a PKCE code.
  // Email template using {{ .TokenHash }}: works even in another browser.
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error(params.get("error_description") ?? "missing code") };
  if (error) {
    console.error("Sign in callback failed:", error.message);
    return fail("link");
  }

  // First sign in? Set up a profile before anything else.
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (userId) {
    const { data: profile } = await supabase.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (!profile) {
      return NextResponse.redirect(
        new URL(`/profile?welcome=1&next=${encodeURIComponent(next)}`, request.url),
      );
    }
  }
  return NextResponse.redirect(new URL(next, request.url));
}
