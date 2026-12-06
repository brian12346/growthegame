import type { HitRequest } from "@/lib/requests";

const STYLES: Record<HitRequest["status"], string> = {
  pending: "bg-amber-100 text-amber-900",
  accepted: "bg-green-100 text-green-900",
  declined: "bg-gray-100 text-gray-600",
  cancelled: "bg-gray-100 text-gray-600",
};

export function statusLabel(r: Pick<HitRequest, "status" | "sent">): string {
  switch (r.status) {
    case "pending":
      return r.sent ? "Waiting for reply" : "Wants to hit";
    case "accepted":
      return "On";
    case "declined":
      return "Declined";
    case "cancelled":
      return "Cancelled";
  }
}

export default function RequestStatus({ r }: { r: Pick<HitRequest, "status" | "sent"> }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${STYLES[r.status]}`}>
      {statusLabel(r)}
    </span>
  );
}
