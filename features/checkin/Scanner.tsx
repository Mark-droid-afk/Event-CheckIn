"use client";
import { useEffect, useRef, useState } from "react";
import { checkIn } from "./checkIn";
export default function Scanner({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const [on, setOn] = useState(false), [msg, setMsg] = useState("");
  const last = useRef("");
  useEffect(() => {
    if (!on) return;
    let stop = () => {}, dead = false;
    import("html5-qrcode").then(({ Html5QrcodeScanner }) => {
      if (dead) return;
      const s = new Html5QrcodeScanner("reader", { fps: 8, qrbox: 220 }, false);
      s.render(async t => { if (t === last.current) return; last.current = t; setMsg(await checkIn(eventId, t)); onDone(); }, () => {});
      stop = () => { s.clear().catch(() => {}); };
    });
    return () => { dead = true; stop(); };
  }, [on, eventId]);
  return (<section className="tile wide">
    <h2>Scan</h2>
    <button onClick={() => setOn(!on)}>{on ? "Stop camera" : "Start camera"}</button>
    {on && <div id="reader" />}
    <p role="status" className="result">{msg}</p>
  </section>);
}
