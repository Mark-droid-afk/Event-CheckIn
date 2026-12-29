"use client";
import { useState } from "react";

/** The picture of a place, or the GatePass logo when there is none. */
export default function VenueImage({ src, name }: { src?: string | null; name: string }) {
  const [broken, setBroken] = useState("");
  const show = src && src !== broken ? src : "";
  // a plain img: the pictures live in Supabase storage, so next/image would need extra setup
  return (
    <img
      className={`ap-venue-img ${show ? "" : "logo"}`}
      src={show || "/logo.png"}
      alt={show ? name : ""}
      loading="lazy"
      onError={() => setBroken(src ?? "")}
    />
  );
}
