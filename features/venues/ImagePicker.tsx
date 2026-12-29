"use client";
import { useState } from "react";
import { uploadPlaceImage } from "./data/venueRepository";
import VenueImage from "./VenueImage";

type Props = { label: string; value: string | null; onChange: (url: string | null) => void };

export default function ImagePicker({ label, value, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError("");
    const result = await uploadPlaceImage(file);
    setBusy(false);
    if ("error" in result) return setError(result.error);
    onChange(result.url);
  };

  return (
    <div className="ap-picker">
      <VenueImage src={value} name="Selected place" />
      <label className="ap-extra">
        {label}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={busy}
          onChange={(e) => pick(e.target.files?.[0])}
        />
        <small className={error ? "err" : "ap-muted"}>
          {error || (busy ? "Uploading…" : "PNG, JPG or WEBP, up to 2 MB.")}
        </small>
      </label>
      {value && (
        <button type="button" className="sm btn-line" onClick={() => onChange(null)}>
          Remove picture
        </button>
      )}
    </div>
  );
}
