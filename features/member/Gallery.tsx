"use client";
import { db } from "@/lib/supabase";
import { shortDate } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import { unwrap, useQuery } from "@/features/live/useQuery";

type Shot = { id: string; url: string; caption: string; event: string; date: string };

export default function Gallery() {
  const { data, error } = useQuery(() => unwrap<Shot[]>(db.rpc("member_gallery")), ["event_photos"], "gallery");
  if (!data) return error ? <p className="ap-empty">Could not load the photos.</p> : <ListSkeleton />;
  const events = [...new Set(data.map((p) => p.event))];
  return (
    <>
      <PageHead title="Gallery" />
      {!data.length && <p className="ap-empty">No photos yet.</p>}
      {events.map((name) => {
        const shots = data.filter((p) => p.event === name);
        return (
          <section className="ap-panel" key={name}>
            <h2>{name}</h2>
            <p className="ap-muted">{shortDate(shots[0].date)}</p>
            <div className="ap-gallery">
              {shots.map((p) => (
                <figure key={p.id}>
                  <a href={p.url} target="_blank" rel="noreferrer">
                    <img src={p.url} alt={p.caption || name} loading="lazy" />
                  </a>
                  <figcaption>{p.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
