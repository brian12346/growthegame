// Hit requests and their messages (server only). Runs as the signed-in
// player: the database only returns requests they're part of, and hides
// any where either player blocked the other.
import "server-only";
import { supabaseForRequest } from "./supabase-server";
import { withPhotos } from "./players";

export type RequestStatus = "pending" | "accepted" | "declined" | "cancelled";

export interface PlayerRef {
  id: string;
  display_name: string;
  ntrp: number | null;
  avatar_path: string | null;
  avatar_url?: string | null;
}

export interface HitRequest {
  id: number;
  from_id: string;
  to_id: string;
  message: string | null;
  proposed_when: string | null;
  status: RequestStatus;
  created_at: string;
  responded_at: string | null;
  court: { name: string | null; slug: string; city: string | null } | null;
  /** The other player, from the signed-in player's point of view. */
  other: PlayerRef;
  /** True if the signed-in player sent it. */
  sent: boolean;
}

export interface HitMessage {
  id: number;
  sender_id: string;
  body: string;
  created_at: string;
}

const PLAYER = "id,display_name,ntrp,avatar_path";
const COLUMNS = `id,from_id,to_id,message,proposed_when,status,created_at,responded_at,
  court:facilities(name,slug,city),
  from:profiles!hit_requests_from_id_fkey(${PLAYER}),
  to:profiles!hit_requests_to_id_fkey(${PLAYER})`;

type Row = Omit<HitRequest, "other" | "sent"> & { from: PlayerRef | null; to: PlayerRef | null };

async function shape(rows: Row[], me: string): Promise<HitRequest[]> {
  const list = rows
    .map((r) => {
      const sent = r.from_id === me;
      const other = sent ? r.to : r.from;
      if (!other) return null; // their profile is hidden from you now
      const { from: _from, to: _to, ...rest } = r;
      void _from;
      void _to;
      return { ...rest, sent, other: { ...other, ntrp: other.ntrp == null ? null : Number(other.ntrp) } };
    })
    .filter((r): r is HitRequest => r !== null);
  const others = await withPhotos(list.map((r) => r.other));
  return list.map((r, i) => ({ ...r, other: others[i] }));
}

export async function getRequests(me: string): Promise<HitRequest[]> {
  const supabase = await supabaseForRequest();
  const { data, error } = await supabase
    .from("hit_requests")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(`Loading requests failed: ${error.message}`);
  return shape((data ?? []) as unknown as Row[], me);
}

export async function getRequest(id: number, me: string): Promise<HitRequest | null> {
  const supabase = await supabaseForRequest();
  const { data, error } = await supabase.from("hit_requests").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Loading request failed: ${error.message}`);
  if (!data) return null;
  const [r] = await shape([data as unknown as Row], me);
  return r ?? null;
}

/** The open (pending or accepted) request between you and another player, if any. */
export async function getOpenRequestWith(me: string, other: string): Promise<HitRequest | null> {
  const supabase = await supabaseForRequest();
  const { data } = await supabase
    .from("hit_requests")
    .select(COLUMNS)
    .in("status", ["pending", "accepted"])
    .or(`and(from_id.eq.${me},to_id.eq.${other}),and(from_id.eq.${other},to_id.eq.${me})`)
    .limit(1);
  const [r] = await shape((data ?? []) as unknown as Row[], me);
  return r ?? null;
}

export async function getMessages(requestId: number): Promise<HitMessage[]> {
  const supabase = await supabaseForRequest();
  const { data, error } = await supabase
    .from("hit_messages")
    .select("id,sender_id,body,created_at")
    .eq("request_id", requestId)
    .order("created_at")
    .limit(500);
  if (error) throw new Error(`Loading messages failed: ${error.message}`);
  return (data ?? []) as HitMessage[];
}

/** Requests waiting for you to answer. */
export async function countWaiting(me: string): Promise<number> {
  const supabase = await supabaseForRequest();
  const { count } = await supabase
    .from("hit_requests")
    .select("id", { count: "exact", head: true })
    .eq("to_id", me)
    .eq("status", "pending");
  return count ?? 0;
}
