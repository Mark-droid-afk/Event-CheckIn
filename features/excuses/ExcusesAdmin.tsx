"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { shortDate } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { unwrap, useQuery } from "@/features/live/useQuery";
import AiButton from "@/features/ai/AiButton";
import ReplyModal from "@/features/ui/ReplyModal";
import { fetchPeople, personName } from "@/features/members/data";
import { EXCUSE_CHIP, fetchExcuses, type Excuse } from "./data";

export default function ExcusesAdmin() {
  const { data, error, reload } = useQuery(
    async () => {
      const [excuses, people, events] = await Promise.all([
        fetchExcuses(),
        fetchPeople(),
        unwrap<{ id: string; name: string; date: string }[]>(db.from("events").select("id,name,date")),
      ]);
      return { excuses, people, events };
    },
    ["excuses"],
    "excuses",
  );
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [deciding, setDeciding] = useState<{ excuse: Excuse; status: "approved" | "declined" } | null>(null);

  if (!data)
    return error ? (
      <p className="ap-empty">Could not load excuse letters. Run the 004 database script.</p>
    ) : (
      <ListSkeleton />
    );
  const { excuses, people, events } = data;
  const of = (s: Excuse["status"]) => excuses.filter((x) => x.status === s).length;
  const shown = excuses.filter((x) => filter === "all" || x.status === filter);

  const send = async (reply: string) => {
    if (!deciding) return "";
    const r = await db.from("excuses").update({ status: deciding.status, reply }).eq("id", deciding.excuse.id);
    if (r.error) return "Could not save your decision.";
    reload();
    window.dispatchEvent(new Event("gp:badges"));
    return "";
  };

  return (
    <>
      <PageHead title="Excuse letters" />
      <div className="ap-stats">
        <Stat value={excuses.length} label="Letters" accent="var(--cyan)" />
        <Stat value={of("pending")} label="Waiting" accent="#ffe08a" />
        <Stat value={of("approved")} label="Accepted" />
        <Stat value={of("declined")} label="Declined" accent="var(--coral)" />
      </div>
      <section className="ap-panel">
        <h2>AI summary</h2>
        <AiButton
          task="excuses"
          label="Summarize waiting letters"
          hint="Sends the letter text, without names, to the AI service."
        />
      </section>
      <div className="ap-filters">
        <button className={`ap-tab ${filter === "pending" ? "on" : ""}`} onClick={() => setFilter("pending")}>
          Waiting
        </button>
        <button className={`ap-tab ${filter === "all" ? "on" : ""}`} onClick={() => setFilter("all")}>
          All
        </button>
      </div>
      <section className="ap-panel">
        {!shown.length ? (
          <p className="ap-empty">No letters here.</p>
        ) : (
          shown.map((x) => {
            const event = events.find((e) => e.id === x.event_id);
            return (
              <div key={x.id} className="ap-fbrow">
                <div className="grow">
                  <b>{personName(people, x.member_id)}</b>{" "}
                  <span className={`ap-chip ${EXCUSE_CHIP[x.status]}`}>{x.status}</span>
                  <br />
                  <small className="ap-muted">
                    {event ? `${event.name} · ${shortDate(event.date)}` : "Event"} · sent {shortDate(x.created_at)}
                  </small>
                  <p>{x.reason}</p>
                  {x.reply && (
                    <p className="ap-reply">
                      <b>Reply:</b> {x.reply}
                    </p>
                  )}
                </div>
                {x.status === "pending" && (
                  <div className="ap-actions">
                    <button className="sm" onClick={() => setDeciding({ excuse: x, status: "approved" })}>
                      Accept
                    </button>
                    <button className="sm btn-line" onClick={() => setDeciding({ excuse: x, status: "declined" })}>
                      Decline
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
      {deciding && (
        <ReplyModal
          title={deciding.status === "approved" ? "Accept excuse?" : "Decline excuse?"}
          message="The member will see your decision."
          action={deciding.status === "approved" ? "Accept" : "Decline"}
          danger={deciding.status === "declined"}
          onClose={() => setDeciding(null)}
          onSend={send}
        />
      )}
    </>
  );
}
