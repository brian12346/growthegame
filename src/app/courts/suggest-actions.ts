"use server";

import { redirect } from "next/navigation";
import { getFacilityBySlug } from "@/lib/data";
import { ALL_ACCESS } from "@/lib/facility";
import { requireUserId } from "@/lib/players";
import {
  BOOKING,
  FEE,
  LIMITS,
  SURFACES,
  type SuggestedChanges,
} from "@/lib/suggestion-options";
import { submitSuggestion } from "@/lib/suggestions";
import type { Access } from "@/lib/types";

function text(formData: FormData, key: string, max: number): string | undefined {
  const v = String(formData.get(key) ?? "").trim().replace(/\s+/g, " ");
  return v ? v.slice(0, max) : undefined;
}

function count(formData: FormData, key: string): number | undefined {
  const raw = String(formData.get(key) ?? "").trim();
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= LIMITS.courts ? n : undefined;
}

function oneOf<T extends string>(formData: FormData, key: string, options: Record<string, unknown> | readonly string[]): T | undefined {
  const v = String(formData.get(key) ?? "");
  const ok = Array.isArray(options) ? options.includes(v) : v in options;
  return ok ? (v as T) : undefined;
}

function url(formData: FormData, key: string): string | undefined {
  const v = text(formData, key, LIMITS.url);
  if (!v) return undefined;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Everything the forms can propose, read from the form. */
function readChanges(formData: FormData): SuggestedChanges {
  const c: SuggestedChanges = {
    name: text(formData, "name", LIMITS.name),
    access: oneOf<Access>(formData, "access", ALL_ACCESS),
    court_count: count(formData, "court_count"),
    lighted_count: count(formData, "lighted_count"),
    surface: oneOf<keyof typeof SURFACES>(formData, "surface", SURFACES),
    fee: oneOf<keyof typeof FEE>(formData, "fee", FEE),
    hours: text(formData, "hours", LIMITS.hours),
    booking: oneOf<keyof typeof BOOKING>(formData, "booking", BOOKING),
    reservation_url: url(formData, "reservation_url"),
    booking_notes: text(formData, "booking_notes", LIMITS.booking_notes),
    website: url(formData, "website"),
    phone: text(formData, "phone", LIMITS.phone),
  };
  return Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)) as SuggestedChanges;
}

/**
 * The form starts filled in with what we know, so keep only the fields the
 * player actually changed. The form sends what we knew as "was_<field>".
 */
function onlyChanged(formData: FormData, changes: SuggestedChanges): SuggestedChanges {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(changes)) {
    const was = String(formData.get(`was_${k}`) ?? "");
    if (String(v) !== was) out[k] = v;
  }
  return out as SuggestedChanges;
}

export async function suggestEdit(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const back = `/courts/${encodeURIComponent(slug)}/suggest`;
  await requireUserId(back);
  const f = await getFacilityBySlug(slug);
  if (!f) redirect("/courts");

  const note = text(formData, "note", LIMITS.note);
  const closed = formData.get("closed") === "on";
  const changes = closed ? {} : onlyChanged(formData, readChanges(formData));
  if (!closed && Object.keys(changes).length === 0 && !note) {
    redirect(`${back}?error=empty`);
  }

  const { error } = await submitSuggestion({
    kind: closed ? "closed" : "edit",
    facility_id: f.id,
    changes,
    note,
  });
  if (error) redirect(`${back}?error=${error}`);
  redirect(`${back}?thanks=1`);
}

export async function suggestNewCourt(formData: FormData) {
  const lat = Number(formData.get("lat"));
  const lng = Number(formData.get("lng"));
  const valid = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const back = valid ? `/courts/add?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}` : "/courts/add";
  await requireUserId(back);
  if (!valid) redirect("/courts/add?error=place");

  const changes = readChanges(formData);
  const note = text(formData, "note", LIMITS.note);
  if (!changes.court_count) redirect(`${back}&error=courts`);

  const { error } = await submitSuggestion({ kind: "new", lat, lng, changes, note });
  if (error) redirect(`${back}&error=${error}`);
  redirect(`${back}&thanks=1`);
}
