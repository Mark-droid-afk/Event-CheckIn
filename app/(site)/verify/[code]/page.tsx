"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { db } from "@/lib/supabase";
import { shortDate } from "@/lib/format";

type Found = { person: string; event: string; date: string; organization: string };

export default function Verify() {
  const { code } = useParams<{ code: string }>();
  const [found, setFound] = useState<Found | null>();
  useEffect(() => {
    db.rpc("verify_certificate", { p_code: code }).then((r) => setFound((r.data as Found[] | null)?.[0] ?? null));
  }, [code]);
  if (found === undefined)
    return (
      <section className="tile ticket">
        <p>Checking…</p>
      </section>
    );
  if (!found)
    return (
      <section className="tile ticket">
        <h2>Not found</h2>
        <p>This certificate code is not in our records.</p>
      </section>
    );
  return (
    <section className="tile ticket">
      <h2>Certificate is valid</h2>
      <p>
        <b>{found.person}</b>
      </p>
      <p>
        attended {found.event} on {shortDate(found.date)}
      </p>
      <p>Issued by {found.organization}</p>
    </section>
  );
}
