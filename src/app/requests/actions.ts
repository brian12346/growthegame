"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireUserId } from "@/lib/players";
import { supabaseForRequest } from "@/lib/supabase-server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(formData: FormData, key: string, max: number): string | null {
  const v = String(formData.get(key) ?? "").trim().slice(0, max);
  return v || null;
}

export async function sendRequest(formData: FormData) {
  const to = String(formData.get("player_id") ?? "");
  if (!UUID.test(to)) redirect("/players");
  const me = await requireUserId(`/players/${to}`);
  const court = Number(formData.get("facility_id"));

  const supabase = await supabaseForRequest();
  const { data, error } = await supabase
    .from("hit_requests")
    .insert({
      from_id: me,
      to_id: to,
      message: text(formData, "message", 500),
      proposed_when: text(formData, "proposed_when", 100),
      facility_id: Number.isSafeInteger(court) && court > 0 ? court : null,
    })
    .select("id")
    .single();
  if (error) {
    const reason = error.message.includes("10 requests")
      ? "limit"
      : error.message.includes("open request")
        ? "open"
        : "send";
    if (reason === "send") console.error("Sending hit request failed:", error.message);
    redirect(`/players/${to}?request_error=${reason}`);
  }
  redirect(`/requests/${data.id}?sent=1`);
}

const ALLOWED = { accept: "accepted", decline: "declined", cancel: "cancelled" } as const;

export async function respondToRequest(formData: FormData) {
  const id = Number(formData.get("request_id"));
  const action = String(formData.get("action")) as keyof typeof ALLOWED;
  if (!Number.isSafeInteger(id) || !(action in ALLOWED)) redirect("/requests");
  await requireUserId(`/requests/${id}`);

  const supabase = await supabaseForRequest();
  // The database checks who may make which change.
  const { error } = await supabase.from("hit_requests").update({ status: ALLOWED[action] }).eq("id", id);
  if (error) {
    console.error("Updating hit request failed:", error.message);
    redirect(`/requests/${id}?error=1`);
  }
  refresh();
}

export async function sendMessage(formData: FormData) {
  const id = Number(formData.get("request_id"));
  if (!Number.isSafeInteger(id)) redirect("/requests");
  const me = await requireUserId(`/requests/${id}`);
  const body = text(formData, "body", 1000);
  if (!body) return;

  const supabase = await supabaseForRequest();
  const { error } = await supabase.from("hit_messages").insert({ request_id: id, sender_id: me, body });
  if (error) {
    console.error("Sending message failed:", error.message);
    redirect(`/requests/${id}?error=${error.message.includes("too fast") ? "fast" : "1"}`);
  }
  refresh();
}
