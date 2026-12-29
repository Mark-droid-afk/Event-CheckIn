"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import Stars from "./Stars";
type Item = { id: string; name: string; role: string; message: string; rating: number };
const Card = ({ f }: { f: Item }) => (
  <article className="fbk">
    <h4>{f.name}</h4>
    <span className="fbk-tag">{f.role}</span>
    <p>{f.message}</p>
    <Stars value={f.rating} />
  </article>
);
export default function FeedbackWall() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    (async () => {
      const q = (cols: string) =>
        db.from("feedback").select(cols).eq("approved", true).order("created_at", { ascending: false }).limit(18);
      const r = await q("id,name,role,message,rating");
      if (!r.error) return setItems((r.data ?? []) as unknown as Item[]);
      const r2 = await q("id,name,message,rating");
      if (r2.error) {
        console.error("Feedback could not load:", r2.error.message);
        setFailed(true);
        return setItems([]);
      }
      setItems(((r2.data ?? []) as unknown as Item[]).map((f) => ({ ...f, role: "Guest" })));
    })();
  }, []);
  if (items === null) return <p className="hint fb-center">Loading feedback…</p>;
  if (failed)
    return (
      <div className="fb-empty fb-center">
        <h3>Feedback is unavailable</h3>
        <p>Please try again in a moment.</p>
      </div>
    );
  if (!items.length)
    return (
      <div className="fb-empty fb-center">
        <h3>No feedback yet</h3>
        <p>Be the first to share how GatePass worked for you.</p>
      </div>
    );
  const cols: Item[][] = [[], [], []];
  items.forEach((f, i) => cols[i % 3].push(f));
  const used = cols.filter((c) => c.length);
  return (
    <div className="fbw loop" style={{ ["--n" as string]: used.length }}>
      {used.map((c, i) => {
        const k = Math.max(1, Math.ceil(3 / c.length));
        const block = (tag: string) =>
          Array.from({ length: k }).flatMap((_, n) => c.map((f) => <Card key={`${tag}-${f.id}-${n}`} f={f} />));
        return (
          <div className="fbcol" key={i} style={{ ["--t" as string]: `${Math.max(24, c.length * k * 9 + i * 4)}s` }}>
            <div className="fbcol-in">
              <div className="blk">{block("a")}</div>
              <div className="blk dup" aria-hidden="true">
                {block("b")}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
