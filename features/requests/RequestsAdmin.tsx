"use client";
import Link from "next/link";
import { useState } from "react";
import { db } from "@/lib/supabase";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { useQuery } from "@/features/live/useQuery";
import ReplyModal from "@/features/ui/ReplyModal";
import { bookingError } from "@/features/events/domain/eventForm";
import { fetchVenues } from "@/features/venues/data/venueRepository";
import { fetchPeople, personName } from "@/features/members/data";
import { fetchRequests } from "./data";
import RequestCard from "./RequestCard";
import type { EventRequest, RequestStatus } from "./domain";

const FILTERS: [RequestStatus | "all", string][] = [
  ["pending", "Waiting"],
  ["approved", "Approved"],
  ["declined", "Declined"],
  ["all", "All"],
];

export default function RequestsAdmin() {
  const { data, error, reload } = useQuery(
    async () => {
      const [requests, venues, people] = await Promise.all([fetchRequests(), fetchVenues(), fetchPeople()]);
      return { requests, venues, people };
    },
    ["event_requests", "venues"],
    "requests",
  );
  const [filter, setFilter] = useState<RequestStatus | "all">("pending");
  const [deciding, setDeciding] = useState<{ request: EventRequest; approve: boolean } | null>(null);

  if (!data)
    return error ? <p className="ap-empty">Could not load requests. Run the 004 database script.</p> : <ListSkeleton />;
  const { requests, venues, people } = data;
  const of = (s: RequestStatus) => requests.filter((r) => r.status === s).length;
  const shown = requests.filter((r) => filter === "all" || r.status === filter);

  const send = async (reply: string) => {
    if (!deciding) return "";
    const { request, approve } = deciding;
    const r = approve
      ? await db.rpc("approve_request", { p_id: request.id, p_reply: reply })
      : await db
          .from("event_requests")
          .update({ status: "declined", reply })
          .eq("id", request.id)
          .eq("status", "pending");
    if (r.error) return bookingError(r.error.message, "Could not save your decision.");
    reload();
    window.dispatchEvent(new Event("gp:badges"));
    return "";
  };

  return (
    <>
      <PageHead title="Event requests" />
      <div className="ap-stats">
        <Stat value={requests.length} label="Requests" accent="var(--cyan)" />
        <Stat value={of("pending")} label="Waiting" accent="#ffe08a" />
        <Stat value={of("approved")} label="Approved" />
        <Stat value={of("declined")} label="Declined" accent="var(--coral)" />
      </div>
      <div className="ap-filters">
        {FILTERS.map(([key, label]) => (
          <button key={key} className={`ap-tab ${filter === key ? "on" : ""}`} onClick={() => setFilter(key)}>
            {label}
          </button>
        ))}
      </div>

      {!shown.length ? (
        <p className="ap-empty">No requests here.</p>
      ) : (
        <div className="ap-cards">
          {shown.map((r) => {
            const venue = venues.find((v) => v.id === r.venue_id);
            return (
              <RequestCard
                key={r.id}
                request={r}
                image={venue?.image_url}
                place={venue?.name ?? (r.venue_name || "No place")}
                by={personName(people, r.member_id)}
              >
                {r.status === "pending" && (
                  <>
                    <button className="sm" onClick={() => setDeciding({ request: r, approve: true })}>
                      Approve
                    </button>
                    <button className="sm btn-line" onClick={() => setDeciding({ request: r, approve: false })}>
                      Decline
                    </button>
                  </>
                )}
                {r.event_id && (
                  <Link href={`/dashboard/events/${r.event_id}`} className="ap-linkbtn">
                    Open event
                  </Link>
                )}
              </RequestCard>
            );
          })}
        </div>
      )}

      {deciding && (
        <ReplyModal
          title={deciding.approve ? "Approve request?" : "Decline request?"}
          message={
            deciding.approve
              ? `"${deciding.request.title}" becomes an event and the person who asked is registered.`
              : `"${deciding.request.title}" will be declined.`
          }
          action={deciding.approve ? "Approve" : "Decline"}
          danger={!deciding.approve}
          onClose={() => setDeciding(null)}
          onSend={send}
        />
      )}
    </>
  );
}
