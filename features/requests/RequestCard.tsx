import { shortDate, timeRange } from "@/lib/format";
import VenueImage from "@/features/venues/VenueImage";
import { REQUEST_CHIP, type EventRequest } from "./domain";

type Props = { request: EventRequest; image?: string | null; place: string; by?: string; children?: React.ReactNode };

export default function RequestCard({ request: r, image, place, by, children }: Props) {
  return (
    <article className="ap-panel ap-card-item">
      <VenueImage src={r.photo_url ?? image} name={place} />
      <h3>{r.title}</h3>
      <p className="ap-muted">
        {[shortDate(r.date), timeRange(r.start_time, r.end_time), place].filter(Boolean).join(" · ")}
      </p>
      <p className="ap-muted">
        {[r.category, r.expected && `${r.expected} people`, by && `asked by ${by}`].filter(Boolean).join(" · ")}
      </p>
      {r.description && <p>{r.description}</p>}
      <span className={`ap-chip ${REQUEST_CHIP[r.status]}`}>{r.status}</span>
      {r.reply && (
        <p className="ap-reply">
          <b>Reply:</b> {r.reply}
        </p>
      )}
      {children && <div className="ap-actions">{children}</div>}
    </article>
  );
}
