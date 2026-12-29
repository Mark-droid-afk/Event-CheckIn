"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { db } from "@/lib/supabase";
export default function Ticket() {
  const { token } = useParams<{ token: string }>();
  const [t, setT] = useState<{ name: string; event: string; date: string } | null>();
  useEffect(() => {
    db.rpc("get_ticket", { t: token }).then((r) => setT(r.data?.[0] ?? null));
  }, [token]);
  if (t === undefined) return <p>Loading…</p>;
  if (!t) return <p>Ticket not found.</p>;
  return (
    <section className="tile ticket">
      <h2>{t.event}</h2>
      <p>{t.date}</p>
      <QRCodeSVG value={token} size={220} marginSize={2} />
      <h2>{t.name}</h2>
      <p>
        Code: <b>{token.slice(0, 8).toUpperCase()}</b>
      </p>
    </section>
  );
}
