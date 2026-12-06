// Choices for the "suggest an edit" and "add a court" forms. Keys match the
// fields allowed in court_suggestions.changes (see the migration).
import type { Access } from "./types";

/** How you get on a court. Groundwork for booking through Grow the Game later. */
export const BOOKING = {
  first_come: "First come, first served (just show up)",
  reserve_online: "Reserve online",
  reserve_phone: "Reserve by phone",
  reserve_in_person: "Sign up in person at the courts",
  mixed: "Some courts reservable, some walk-up",
  members_only: "Members only",
} as const;
export type Booking = keyof typeof BOOKING;

export const FEE = {
  free: "Free",
  paid: "Costs money to play",
} as const;

export const SURFACES = {
  hard: "Hard",
  clay: "Clay",
  grass: "Grass",
  artificial_turf: "Artificial turf",
  carpet: "Carpet / indoor",
} as const;

export const SUGGEST_ACCESS: Access[] = ["public", "school", "club", "residential", "private"];

/** The proposed values one suggestion can carry. Only changed fields are sent. */
export interface SuggestedChanges {
  name?: string;
  access?: Access;
  court_count?: number;
  lighted_count?: number;
  surface?: keyof typeof SURFACES;
  fee?: keyof typeof FEE;
  hours?: string;
  booking?: Booking;
  reservation_url?: string;
  booking_notes?: string;
  website?: string;
  phone?: string;
}

/** Field limits, shared by the form inputs and the server-side check. */
export const LIMITS = {
  name: 120,
  hours: 200,
  booking_notes: 500,
  url: 300,
  phone: 30,
  note: 1000,
  courts: 60,
} as const;
