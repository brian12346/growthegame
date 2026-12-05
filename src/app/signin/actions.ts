"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { accountsEnabled, googleSignInEnabled, supabaseForRequest } from "@/lib/supabase-server";

async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "growthegame.tennis";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function callbackUrl(origin: string, next: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function signInWithEmail(formData: FormData) {
  if (!accountsEnabled()) redirect("/signin");
  const next = safeNext(formData.get("next"));
  const email = String(formData.get("email") ?? "").trim();
  const back = `/signin?next=${encodeURIComponent(next)}`;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    redirect(`${back}&error=email`);
  }

  const supabase = await supabaseForRequest();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: callbackUrl(await siteOrigin(), next), shouldCreateUser: true },
  });
  if (error) {
    console.error("Email sign in failed:", error.message);
    redirect(`${back}&error=${error.status === 429 ? "rate" : "send"}`);
  }
  redirect(`${back}&sent=1`);
}

export async function signInWithGoogle(formData: FormData) {
  if (!accountsEnabled() || !googleSignInEnabled()) redirect("/signin");
  const next = safeNext(formData.get("next"));
  const supabase = await supabaseForRequest();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(await siteOrigin(), next) },
  });
  if (error || !data.url) {
    console.error("Google sign in failed:", error?.message);
    redirect(`/signin?next=${encodeURIComponent(next)}&error=google`);
  }
  redirect(data.url);
}

export async function signOut() {
  if (accountsEnabled()) {
    const supabase = await supabaseForRequest();
    await supabase.auth.signOut();
  }
  redirect("/");
}
