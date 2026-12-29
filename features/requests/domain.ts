export type RequestStatus = "pending" | "approved" | "declined" | "cancelled";
export type EventRequest = {
  id: string;
  member_id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  venue_id: string | null;
  venue_name: string;
  expected: number | null;
  photo_url: string | null;
  status: RequestStatus;
  reply: string;
  event_id: string | null;
  created_at: string;
};
export const REQUEST_CHIP: Record<RequestStatus, string> = {
  pending: "pending",
  approved: "on",
  declined: "live-off",
  cancelled: "live-off",
};
