"use client";
import { useState } from "react";
import { IDLE_CHOICES, idleMinutes, setIdleMinutes } from "@/features/shell/idle";

export default function IdleChoice() {
  const [minutes, setMinutes] = useState(idleMinutes);
  return (
    <label className="ap-extra">
      Sign me out when this device is left alone for
      <select
        value={minutes}
        onChange={(e) => {
          const n = Number(e.target.value);
          setMinutes(n);
          setIdleMinutes(n);
        }}
      >
        {IDLE_CHOICES.map((n) => (
          <option key={n} value={n}>
            {n} minutes
          </option>
        ))}
      </select>
    </label>
  );
}
