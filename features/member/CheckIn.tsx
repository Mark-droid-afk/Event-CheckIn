"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import PageHead from "@/features/shell/PageHead";
import { memberError } from "./data";

/** Opened by scanning the poster at the venue. The member presses the button to check in. */
export default function CheckIn() {
  const [code, setCode] = useState<string | null>(null);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setCode(new URLSearchParams(window.location.search).get("code") ?? "");
  }, []);

  const checkIn = async () => {
    setBusy(true);
    setError("");
    const r = await db.rpc("member_self_checkin", { p_code: code });
    setBusy(false);
    if (r.error) return setError(memberError(r.error.message));
    setDone(r.data as string);
  };

  return (
    <>
      <PageHead title="Check in" />
      <section className="ap-panel ap-poster">
        {done ? (
          <p className="ap-result ok" role="status">
            You are checked in to {done}
          </p>
        ) : code ? (
          <>
            <p>Press the button to record your attendance.</p>
            <button className="btn dark" onClick={checkIn} disabled={busy}>
              {busy ? "Checking in…" : "Check me in"}
            </button>
          </>
        ) : (
          <p>Scan the check-in poster at the venue with your phone camera.</p>
        )}
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <Link href="/member/history" className="ap-linkbtn">
          My attendance
        </Link>
      </section>
    </>
  );
}
