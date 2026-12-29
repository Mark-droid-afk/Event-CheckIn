"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
export default function Splash() {
  const [phase, setPhase] = useState<"show" | "leave" | "gone">("show");
  useEffect(() => {
    try {
      if (sessionStorage.getItem("welcomed")) return setPhase("gone");
    } catch {}
    const t1 = setTimeout(() => setPhase("leave"), 2200);
    const t2 = setTimeout(() => {
      setPhase("gone");
      try {
        sessionStorage.setItem("welcomed", "1");
      } catch {}
    }, 2900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);
  if (phase === "gone") return null;
  const skip = () => {
    setPhase("gone");
    try {
      sessionStorage.setItem("welcomed", "1");
    } catch {}
  };
  return (
    <div
      className={`splash ${phase === "leave" ? "leave" : ""}`}
      onClick={skip}
      role="dialog"
      aria-label="Welcome to GatePass"
    >
      <Image src="/logo.png" alt="" width={150} height={150} priority className="splash-logo" />
      <p className="splash-small">Welcome to</p>
      <h1 className="splash-title">
        <span>Gate</span>
        <span>Pass</span>
      </h1>
      <p className="splash-tag">Scan · Check in · Enjoy</p>
      <div className="splash-bar">
        <i />
      </div>
      <button className="splash-skip" onClick={skip}>
        Skip
      </button>
    </div>
  );
}
