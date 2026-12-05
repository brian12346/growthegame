"use server";

import { redirect } from "next/navigation";
import { REPORT_REASONS } from "@/lib/player-options";
import { requireUserId } from "@/lib/players";
import { supabaseForRequest } from "@/lib/supabase-server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function target(formData: FormData): string {
  const id = String(formData.get("player_id") ?? "");
  if (!UUID.test(id)) redirect("/players");
  return id;
}

export async function blockPlayer(formData: FormData) {
  const other = target(formData);
  const me = await requireUserId(`/players/${other}`);
  if (other === me) redirect("/profile");
  const supabase = await supabaseForRequest();
  const { error } = await supabase.from("blocks").insert({ blocker_id: me, blocked_id: other });
  if (error && error.code !== "23505") {
    console.error("Block failed:", error.message);
    redirect(`/players/${other}?error=block`);
  }
  // Their profile is now hidden from you (and yours from them).
  redirect("/players?blocked=1");
}

export async function reportPlayer(formData: FormData) {
  const other = target(formData);
  const me = await requireUserId(`/players/${other}`);
  const reason = String(formData.get("reason") ?? "");
  const details = String(formData.get("details") ?? "").trim().slice(0, 1000);
  if (!(reason in REPORT_REASONS) || other === me) redirect(`/players/${other}?error=report`);

  const supabase = await supabaseForRequest();
  const { error } = await supabase
    .from("reports")
    .insert({ reporter_id: me, reported_id: other, reason, details: details || null });
  if (error) {
    console.error("Report failed:", error.message);
    redirect(`/players/${other}?error=report`);
  }
  if (formData.get("also_block") === "on") {
    await supabase.from("blocks").insert({ blocker_id: me, blocked_id: other });
    redirect("/players?reported=1&blocked=1");
  }
  redirect(`/players/${other}?reported=1`);
}
