import { shortDate } from "@/lib/format";
import type { Announcement } from "./data";

export default function AnnouncementList({
  items,
  action,
}: {
  items: Announcement[];
  action?: (a: Announcement) => React.ReactNode;
}) {
  if (!items.length) return <p className="ap-empty">No announcements yet.</p>;
  return (
    <>
      {items.map((a) => (
        <div key={a.id} className="ap-fbrow">
          <div className="grow">
            <b>{a.title}</b> {a.pinned && <span className="ap-chip pending">Pinned</span>}
            <br />
            <small className="ap-muted">{shortDate(a.created_at)}</small>
            <p>{a.body}</p>
          </div>
          {action?.(a)}
        </div>
      ))}
    </>
  );
}
